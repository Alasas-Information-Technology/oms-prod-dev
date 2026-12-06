# Vendor portal phase 1: prompts (26 Nov 2026)

Spec: `VENDOR-PORTAL-SPEC.md`. SQL: `vendor-portal-01-phase-1.sql`. Design: `VENDOR-PORTAL-REDESIGN.md` and the canvas "Vendor Portal Mobile" (https://claude.ai/artifact/8BGNzX84JcVCqofBenifYE).

**Do not run SU2** of the sourcing series. VU2 here replaces it, on the new portal. The sourcing back end (SC1 to SC5) runs as planned; VP1 needs SC3.

**Before VP0**, copy these into `oms-prod-dev/docs/`:
- `VENDOR-PORTAL-SPEC.md`;
- `VENDOR-PORTAL-REDESIGN.md`;
- the SQL file, into `docs/sql/`.

Export the 9 canvas artboards as PNG into `docs/design/vendor-portal/`, so Codex can look at them.

Who runs what:
- **Back end: Antigravity**, prompts VP0 to VP3, in `oms-backend` (VP0 reads both checkouts). Paste BACKEND RULES, then FAST TESTS, then the prompt.
- **Front end: Codex**, prompts VU1 to VU5, in `oms-prod-dev`. Paste FRONTEND RULES, then FAST UI TESTS, then the prompt.

## Order

| # | Who | Prompt | Needs | What |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Antigravity | VP0 🛑 | | Read-only audit. Send me the report. Can run now, alongside the sourcing series |
| 2 | You | `vendor-portal-01` | VP0 says "File vendor-portal-01 fits: yes"; `sourcing-01` already run | Tables and columns |
| 3 | Antigravity | VP1 | file, SC3 | Roles and permissions, language layer, Arabic texts for the sourcing vendor API, portal me, home, notifications, help, dev data |
| 4 | Codex | VU1 | VP1 | Shell, English and Arabic, right to left, redirects, Home, notifications, preferences, help |
| 5 | Antigravity | VP2 | VP1 | Document requirements (HR), seed, company documents, review, expiry job |
| 6 | Codex | VU2 | VP1, SC3 | Tenders, Tender, Send a CV, My CVs |
| 7 | Antigravity | VP3 🛑 | VP2 | Company profile, vendor users, full proof |
| 8 | Codex | VU3 | VP3 | Company profile, company documents, users |
| 9 | Codex | VU4 | VP2 | HR: requirements settings and the review queue |
| 10 | Codex | VU5 🛑 | VU4 | Accessibility in both languages, 390 px, one run of the series, clean-up |

These pairs can run at the same time: rows 4 and 5, rows 6 and 7, and rows 8 and 9.

---

## BACKEND RULES (Antigravity)

````
BACKEND RULES
1. Source of truth: oms-prod-dev/docs/VENDOR-PORTAL-SPEC.md. Section 7 is the API contract: paths, field names, shapes, status codes and error codes are frozen. Section 7.2 changes the sourcing vendor API only additively; everything else in docs/SOURCING-PHASE-1-SPEC.md section 8.2 stays. If the code or the database makes the contract impossible, STOP that item, write it under "Contract gaps" in the report with the exact reason, and continue with the rest. Never change the contract on your own: the front end is built by another agent against it.
2. NestJS, Controller -> Service -> Repository. Raw parameterised SQL in repository files only; each query written out in full, never assembled from fragments or concatenated. Follow NESTJS-STRUCTURE-SIMPLIFICATION.md. New code goes in src/modules/vendor-portal/ (portal, notifications, company, company-documents, document-requirements, document-review, users, jobs; sentences in vendor-portal.texts.ts) and the shared language helper in src/common/i18n/. Other modules only through their exported services. Reuse the sourcing vendor guard; do not write a second one.
3. Names: no prompt numbers (VP, VU), version words or "phase" in any file, class, table, column, route or test name. Allowed in commit messages and report titles only.
4. Languages (spec section 2): every server sentence on /vendor/* exists in en and ar as ICU MessageFormat (intl-messageformat), Arabic plurals with all six categories, numbers with Western digits (ar-AE-u-nu-latn), Gregorian dates. The request language comes from Accept-Language (en or ar; anything else en); set Content-Language. Never build a sentence by joining fragments. Names, codes, emails and file names are never translated.
5. Privacy and isolation: the vendor id comes from the vendor guard (the caller's own user record), never from the request; another vendor's ids answer 404. Files are streamed, never logged; the original file name lives only in the database. Never log or return a set-password link or token. No candidate name, user email or phone number in any log line or event.
6. Credentials only from environment variables (E2E_ADMIN_USER, E2E_ADMIN_PASSWORD, E2E_PERSONA_PASSWORD, SOURCING_HASH_KEY, the DB_* settings, ALLOWED_DB_NAMES, mail settings if any). Never write a password, key, token or link with a token into code, docs, reports, logs, test output or commits. Never sign a token in test code: log in through the API. Never print email addresses or employee numbers; users appear as displayName.
7. Database: DIEZ-BUILD-DB, a development database. You never create, alter or drop a table, column, constraint, index, view or trigger: the SQL files are mine and the user runs them. If the schema needs a change, stop and tell me. Data writes only through the application's services, a saved idempotent script with a restore that refuses to run unless DB_NAME() is in ALLOWED_DB_NAMES, or a test that cleans up after itself. Every data write is listed in the report.
8. Test data: tests create their own rows with codes or names starting ZZ_E2E and remove them in a finally block (or use a rolled-back transaction). The DEV data of spec section 9 and of the sourcing spec section 10 is permanent dev data with its own restore script; tests may read it but never change it.
9. Email: nothing is ever sent to a real address. Dev and test addresses end in .test. Mail goes only through VendorMailer and its gate; without a sender the event EMAIL_SKIPPED_NO_SENDER (or the document event EMAIL_SKIPPED) is recorded.
10. Tests: a feature is done when its spec section 8 tests exist and pass. Show the command and its summary line for every PASS. A test that cannot run is NOT RUN with the reason. A test with a mocked database is MOCKED and not evidence.
11. One commit per prompt: "vendor-portal: <prompt> <short title>". Do not push, do not amend.
12. Report: docs/reports/<prompt>-report.md, one page: what was built, files, a test table (PASS, FAIL, SLOW, NOT RUN, MOCKED), commands with trimmed output, data written, Contract gaps, Differences, open questions, commit hash.
13. Type check (tsc --noEmit) at the start and the end: no new errors; zero errors in files you changed. State both counts.
14. HOW TO WORK: solve problems inside the item. Stop only for: a missing environment variable, the wrong database, a needed schema change, or a contract gap. Say which, and continue with the items that do not depend on it.
````

## FAST TESTS (Antigravity)

````
FAST TESTS (on top of the backend rules; where they differ, this block wins)
1. Write tests only for the IDs the prompt lists. One test per ID; two IDs with the same setup may share a test that names both.
2. Run only the test files you created or changed. Not whole folders.
3. Prefer service-level integration tests inside a rolled-back transaction. At most one full HTTP chain per prompt.
4. Time-based rules (expiry, reminders, deadlines) are tested with an injected clock, never by waiting.
5. A test running longer than 2 minutes: stop it, report SLOW with what it waited for, move on.
6. A failing test: fix and re-run that test only (-t), not the file.
7. Report: one page; trim output to summary lines.
````

---

## VP0. Audit (read-only) 🛑

````
[BACKEND RULES]
[FAST TESTS]

TASK VP0: READ-ONLY AUDIT for oms-prod-dev/docs/VENDOR-PORTAL-SPEC.md. Change no code and no data. Read the whole spec and docs/VENDOR-PORTAL-REDESIGN.md first. Answer each point with file paths, line numbers and real query output (counts and codes only; no names, emails or phone numbers). "Not found" is an answer. Print DB_NAME() first.

1. FILE FIT. Read docs/sql/vendor-portal-01-phase-1.sql. For vendor.tbl_Vendors, auth.tbl_Users, masters.tbl_Employee_Document_Type and masters.tbl_Sourcing_Decline_Reasons print every column (name, type, nullable), key, index, trigger and row count. Is type_id the primary key of tbl_Employee_Document_Type and a uniqueidentifier? Does anything the file adds already exist? Has sourcing-01 run? Would anything refuse the file? End with "File vendor-portal-01 fits: yes" or "no, because …".
2. SOURCING STATE. Which sourcing prompts are done (SC1 to SC5: commits and reports). Does the vendor guard exist (file, cache, errors)? Where do the vendor sentences live (sourcing.texts.ts or other), how many, and how are they built? countries.ts: source and fields. Is brief_template a sourcing setting, and how is the registry merged (so brief_template_ar and vendor_help_* can be added)?
3. VENDOR MASTER. Which columns of vendor.tbl_Vendors can fill spec 7.3 (trade licence no and expiry, TRN, address, phone, email, contacts). Is there a contacts table? Count of vendors and of vendor users per vendor (counts only). Which DEV vendors have exactly one user.
4. USERS AND INVITES. How internal and vendor users are created today: service, file, API. Is there an invitation or set-password flow (token table, expiry, email)? How deactivation ends sessions. Last sign-in: which column, if any. The CK_Users_Identity rule for vendor users.
5. ROLES AND PERMISSIONS. Roles VENDOR, ADMIN and every HR role (codes, user counts). Do VENDOR_ADMIN or any VENDOR_COMPANY_*, VENDOR_USERS_*, VENDOR_DOCUMENT_* permissions exist? The seed script pattern used by SC1.
6. NOTIFICATIONS. The in-app notification service and table: columns. Does it store text, or a code plus parameters? Can vendor users receive notifications? How unread counts are read. What a language-aware read needs (spec B-V11): reuse, an added parameters column (schema change: tell me), or a separate vendor notification store.
7. FILES. The FileStorage layer and envelope encryption used by employee documents and CVs: classes, files, how sourcing reuses them, container naming, the magic-byte checks for PDF, JPEG and PNG, and the encrypted-PDF check.
8. JOBS. The scheduler used by the sourcing jobs: how to add a daily 06:00 Dubai job with locking.
9. LANGUAGE. Is intl-messageformat (or another ICU library) installed in oms-backend? Does any code read Accept-Language today?
10. FRONT END (oms-prod-dev). The vendor layout today (VendorHeader, VendorSidebar, layout file) and every /vendor/* page with its data source (fixture file or API). Any i18n library (next-intl or other) and any RTL handling. Where the DIEZ logo files are (paths, formats, any Arabic or white version). How fonts are loaded (next/font or CSS). Token names in globals.css, and whether a field-border token exists. Components for bottom sheet, dialog, toast, segmented control, file input, chips. The API client and how it sets headers. The middleware or config where redirects live.
11. CONFLICTS. Anything in the spec that conflicts with the code, and anything the spec needs that does not exist.

OUTPUT docs/reports/VP0-report.md: one section per item, then "File vendor-portal-01 fits", "Contract gaps", "Risks", "Safe to proceed after the file: yes or no". Commit only the report. STOP.
````
🛑 Send me the report. If the file needs a change I send a new version before you run it.

---

## VP1. Roles, language layer, portal me, home, notifications

````
[BACKEND RULES]
[FAST TESTS]

TASK VP1 (spec 1, 2, 7.1, 7.2, 9). Needs the SQL file and SC3.

0. Read docs/reports/VP0-report.md and follow what it found.
1. ROLES AND PERMISSIONS (seed script, idempotent, with a restore): role VENDOR_ADMIN ("Vendor administrator"); the permissions of spec section 1 with their grants; HR roles from VP0. A vendor user is VENDOR plus optionally VENDOR_ADMIN.
2. LANGUAGE LAYER in src/common/i18n/: read the request language (L2), set Content-Language, format ICU messages (intl-messageformat; add it if VP0 found none), dates, times, numbers and money as L4. One helper for "n working days left", "Closes today", "Expires in n days", "Expired".
3. SOURCING TEXTS IN ARABIC (spec 7.2): every sentence the sourcing vendor endpoints return gets its ar form; decline reasons answer label_ar in Arabic; countries.ts gains Arabic names from Unicode CLDR (source and version noted in the file); the brief uses brief_template_ar when set, otherwise the English brief with language "en" and the L6 notice. Add the sourcing settings keys brief_template_ar (TEMPLATE, may be empty), vendor_help_email, vendor_help_phone, vendor_help_hours_en, vendor_help_hours_ar (may be empty), following the registry merge rule. Additive list changes: q, timeText, tone; statusCounts on candidates.
4. PORTAL: GET /vendor/portal/me (modules: home and tenders true; awarded, people, invoices false), PUT /vendor/portal/me/preferences (vendor.tbl_Vendor_User_Preference), GET /vendor/portal/home and GET /vendor/portal/needs-you with the needs-you order of 7.1 (the document kinds return nothing until VP2: leave a clear seam), GET /vendor/portal/help.
5. NOTIFICATIONS for vendor users (7.1): list, read, read-all, unread count; rendered at read time in the reader's language, as VP0 decided. Notify vendor users of a new invitation and of deadline reminders through this path (the sourcing jobs call it).
6. DEV DATA (spec 9): VENDOR_ADMIN for one user per DEV vendor; a member user through the service where a DEV vendor has only one (.test address, reported by displayName); one DEV vendor user set to ar. Restore script.
7. TESTS: B-V1, B-V2 (tender kinds only now; the document kinds in VP2), B-V3, B-V4, B-V11.
````

---

## VP2. Document requirements, company documents, review, expiry job

````
[BACKEND RULES]
[FAST TESTS]

TASK VP2 (spec 5, 7.3 documents, 7.5). Needs VP1.

1. REQUIREMENTS (HR API 7.5): list, options, create, edit, history. Rules D1 to D5: reason required, one history row per changed field in one batch, rowVersion check (409 REQUIREMENT_CHANGED), code and scope immutable, nameAr required while active, PERSON inherits file rules from the employee document type and refuses its own, one PERSON requirement per type, remind days 1 to 365 (at most 5, sorted, no repeats).
2. SEED (data script, idempotent, with a restore): the requirements of spec section 5. Person rows only for employee document types that exist; report the missing ones by code.
3. COMPANY DOCUMENTS (vendor API 7.3): list with the derived state of D12 and the D6 note; upload (multipart) with the D9 date rules and the D11 file checks, stored through FileStorage with the same envelope encryption as employee documents (reuse; do not copy), container vendor-documents, version numbered under UPDLOCK; D7 auto-accept; own-file stream; rate limit 20 per user per 10 minutes.
4. REVIEW (HR API 7.5): queue with tabs and counts, detail with versions and events, inline file (VIEWED_BY_HR), accept (optional expiry correction: EXPIRY_CORRECTED), reject with reason; ALREADY_REVIEWED, NOT_LATEST. In-app notification to the vendor's admins and the uploader on accept and reject.
5. EXPIRY JOB (D10): daily at 06:00 Dubai with locking; reminders once per document and reminder day (tbl_Vendor_Document_Reminder), EXPIRED on the day (remind_day 0); notifications as in item 4; email only through the VendorMailer gate.
6. HOME: fill the document seam of VP1 (needs-you kinds 1, 4, 5).
7. TESTS: B-V2 (document kinds), B-V5, B-V6, B-V7, B-V8 (documents and notifications), B-V9.
````

---

## VP3. Company profile, vendor users, proof 🛑

````
[BACKEND RULES]
[FAST TESTS]

TASK VP3 (spec 7.3 company, 7.4). Needs VP2.

1. GET /vendor/account/company from the vendor master columns VP0 listed; missing fields null.
2. USERS (7.4): list (no emails returned); add through the existing user creation and set-password flow VP0 found (UserType VENDOR, the caller's vendor_id, roles VENDOR and optionally VENDOR_ADMIN; invitation through VendorMailer; EMAIL_SKIPPED_NO_SENDER without a sender); change admin and active with LAST_ADMIN and CANNOT_CHANGE_SELF; deactivation ends sessions as the admin tool does and clears the vendor guard cache. If VP0 found no invitation flow, write it under Contract gaps and build add-user so that the user is created INVITED and a DIEZ admin completes activation with the existing tool; say exactly how.
3. TESTS: B-V8 (users), B-V10.
4. PROOF: run every vendor-portal test file once (B-V1 to B-V11), plus the sourcing vendor test files touched by VP1, in one command. Report each ID. List every route of spec 7 with "built" or "gap".
````
🛑 Send me the report before VU3.

---

## FRONTEND RULES (Codex)

````
FRONTEND RULES (read all of this before you start)
PROJECT. DIEZ Outsource Management System (OMS). Next.js app in this repository (oms-prod-dev). The back end is a separate NestJS service (oms-backend) built by another agent; you do not change it. Spec: docs/VENDOR-PORTAL-SPEC.md (section 2 language and layout, 3 shell, 4 screens and fixed copy, 5 document rules, 7 the API contract you code against, 8 test IDs). The sourcing vendor API is docs/SOURCING-PHASE-1-SPEC.md section 8.2 plus spec 7.2. Design: docs/design/vendor-portal/ (match it; the spec wins where they differ) and docs/VENDOR-PORTAL-REDESIGN.md sections 6 to 8. Read docs/reports/VP0-report.md item 10 first.

1. The contract is fixed. Type it once in lib/vendor-portal/types.ts (and lib/sourcing/types.ts for the sourcing vendor API, if it does not exist yet) and call it through one client file per area built on the app's existing API client (no second HTTP layer). Every /vendor/* call sends Accept-Language with the user's language. If the running back end answers differently, do not adapt the UI to it: write it under "Contract gaps" with the request and the real response (no tokens) and continue.
2. Server sentences (statuses, times, summaries, errors, needs-you, notifications, document states) come from the API. Never compose them in the browser. The only copy you write is spec 4.3, in message files messages/vendor/en.json and messages/vendor/ar.json (or the i18n library VP0 found), word for word.
3. Language and layout (spec section 2): <html lang> and dir set for vendor pages; logical CSS properties only (no left/right margins, paddings, positions or text-align); directional icons mirror in Arabic; names, codes, emails, phone numbers and file names in <bdi>; phone numbers and codes LTR; dates and numbers as the API sends them. Arabic font IBM Plex Sans Arabic via next/font, brand fonts after it in the stack. The language choice is saved with PUT /vendor/portal/me/preferences and applied without a full reload.
4. No mock data in the app, no placeholder people, no hard-coded vendors, statuses or settings values. Remove the vendor portal fixture pages and data this work replaces, and list what you removed. Tabs and sections whose data does not exist are hidden (modules from /vendor/portal/me), never faked.
5. Theme: colours, spacing, radius and fonts only from the tokens in globals.css. One addition is allowed and required: --field-border: #8F8A80 (3.4:1 on white) for inputs, selects, checkboxes and radios on vendor pages; --border stays for card dividers. Primary buttons are --primary fill with --secondary (navy) label (5.6:1); never white text on --primary. Status chips use the .req-theme semantic pairs. Reuse the existing components (dialog, sheet, toast, tabs, chips, buttons, file input) and say which; build a new shared component only when none exists. The new vendor shell replaces VendorHeader and VendorSidebar for vendor pages.
6. The distinctive elements: the CV squares (filled navy = sent, outlined = free, muted when closed, with "n of N CVs" beside and as the accessible name) and the money track (phase 2, not built now). Everything else stays quiet: no KPI tiles, no gradients, no all-caps labels.
7. Accessibility: controls at least 44 px (bottom bar items 56 px, main buttons 48 px); colour never the only signal; keyboard operable with visible focus (2 px ring, offset 2 px, navy); sheets and dialogs trap focus, close on Escape, return focus to the trigger, and ask before closing with unsaved input; live regions for upload results and toasts; prefers-reduced-motion respected; form errors as spec T3 (summary at the top that takes focus, links to fields, aria-invalid, message under the field). 390 px and 1440 px with no horizontal page scroll in either direction.
8. Words: sentence case. Dates and times as the API sends them.
9. Credentials only from environment variables: E2E_ADMIN_USER, E2E_ADMIN_PASSWORD, E2E_PERSONA_PASSWORD (for the dev personas, the HR persona and the DEV vendor users listed by SC1 and VP1), and the API base URL variable the project already uses. Never write a password, token or tokened link into code, tests, screenshots, reports or commits. Log in through the API in test setup.
10. Tests: Playwright, Chromium. Data set up through the API on DEV data, restored by the test. Write tests only for the IDs a prompt lists.
11. The project's type check and lint for the files you changed (zero errors in those files; state the totals).
12. One commit per prompt: "vendor-portal-ui: <prompt> <short title>". Do not push, do not amend. No prompt numbers in names.
13. Report docs/reports/<prompt>-report.md, one page: built, files, components reused, files removed, test table (PASS, FAIL, SLOW, NOT RUN), commands with summary lines, Contract gaps, Differences, open questions, commit hash.
14. HOW TO WORK: solve problems inside the item. Stop only for a missing environment variable, a back end that is not running (say what you tried), or a contract gap that blocks the item; continue with the rest.
````

## FAST UI TESTS (Codex)

````
FAST UI TESTS (on top of the frontend rules; where they differ, this block wins)
Time budget: the whole test step of a prompt takes at most 10 minutes. Code first, tests last.
1. One Playwright spec file per prompt, holding at most 2 tests (the IDs the prompt lists, merged where they share setup). No other new tests, and no component tests unless the prompt asks for them.
2. Run exactly: npx playwright test <that file> --project=chromium --workers=1 --retries=0 --trace=off --reporter=line. Never run the whole suite, other browsers, or other files (VU5 alone runs the series once).
3. Reuse one running app: start the dev server once before testing (or use the one already running), with reuseExistingServer true. Never start a server per test or per file. Before the run, open each page you test once, so Next.js has compiled it.
4. Log in once per run through the API in a global setup, saved as storageState and reused by every test. Never log in through the login page.
5. Set data up through the API, in the test's own beforeAll. No clicking through other screens to prepare data. No waiting for scheduled jobs.
6. No page.waitForTimeout above 500 ms. Wait for a role, text or network response with expect(...).toBeVisible() or waitForResponse. Default timeouts: 15 s per expect, 60 s per test. A test that hits 60 s is SLOW: stop, record it, move on.
7. On failure, fix and re-run that one test with -g "<ID>", at most twice. After that, mark it FAIL with the error and move on. Never re-run the passing ones.
8. Screenshots are taken inside the same tests (page.screenshot), at 390 px. At most 2 per prompt, under docs/evidence/vendor-portal/, no separate screenshot runs.
9. Type check and lint only the files you changed (eslint <files>; tsc --noEmit once at the end). Do not run the full lint before you start; record the count from the end run only.
10. Accessibility (axe) runs only in VU5.
11. If you are already over budget: stop testing, commit the code, and write the report with what ran (PASS, FAIL, SLOW, NOT RUN).
````

---

## VU1. Shell, English and Arabic, Home (needs VP1)

````
[FRONTEND RULES]
[FAST UI TESTS]

TASK VU1: spec 2, 3, 4.1 H1, A5, A6, A7, 7.1.
1. LANGUAGE: the i18n setup VP0 found (or next-intl if none), message files with every key of spec 4.3 in en and ar, language from /vendor/portal/me (first visit: browser language, rule L1), lang and dir on <html>, Accept-Language on every vendor call, IBM Plex Sans Arabic through next/font.
2. SHELL: app bar (avatar opens the account sheet, the existing DIEZ logo with "Supplier portal", bell with unread count), bottom bar under 1024 px and left rail at 1024 px and wider with only the live modules, the account sheet of spec 3 (Users only for vendor admins), centred 720 px column on desktop, safe-area padding, the --field-border token.
3. REDIRECTS: every old route of spec 3, as permanent redirects in the place VP0 found; remove the old pages and their fixture data and list them.
4. HOME (H1): needs-you cards (at most 3, "See all n" opens a full list page /vendor/needs-you), open tenders scroller, empty state. Targets map to routes in one function.
5. NOTIFICATIONS (A5), PREFERENCES (A6), HELP (A7) with copy buttons (clipboard with a select-text fallback).
6. TESTS (one file, 2 tests): F-V1; F-V9. Screenshots: Home in English and Home in Arabic.
````

---

## VU2. Tenders (needs VP1 and SC3; replaces sourcing SU2)

````
[FRONTEND RULES]
[FAST UI TESTS]

TASK VU2: spec 4.1 T1 to T4, sourcing 8.2 with spec 7.2.
1. T1 /vendor/tenders: search (q, 400 ms debounce), segments Open, Answered, Closed with counts, cards as spec, Show more.
2. T2 /vendor/tenders/[invitationId]: deadline card, Your CVs with Withdraw (confirm) and Replace, the brief with the L6 notice and an LTR block when the brief is English in Arabic, Accept, Decline sheet (reasons from the API; text for OTHER), sticky "Send a CV", after-deadline state with the reason as text.
3. T3 /vendor/tenders/[invitationId]/cv (and ?replace=): file card once chosen, the fields and help text, client checks, error summary of spec T3, sticky Cancel and Send CV, return to T2 with the toast and the new CV highlighted. Every error code shown with its API message.
4. T4 /vendor/tenders/cvs with status pills from statusCounts.
5. TESTS (one file, 2 tests): F-V2; F-V3. Screenshots: T2 with CV squares, and T3 with the error summary, both at 390 px (one in Arabic).
````

---

## VU3. Company profile, documents, users (needs VP3)

````
[FRONTEND RULES]
[FAST UI TESTS]

TASK VU3: spec 4.1 A2, A3, A4, 7.3, 7.4.
1. A2 /vendor/account/company: facts (missing ones left out, not shown as empty), the change sentence and the help contact.
2. A3 /vendor/account/documents: summary line, one card per requirement with state chip, expiry text, reject reason, the D6 note, Upload or Upload a new version; /vendor/account/documents/[requirementId]: the file and only the fields the rules ask for, client checks, error summary as T3, success back to the list with the card updated.
3. A4 /vendor/account/users: the list for everyone; for canManage, Add a user (sheet), Make or Remove admin, Deactivate or Reactivate with confirm; LAST_ADMIN and CANNOT_CHANGE_SELF shown as their API messages.
4. TESTS (one file, 2 tests): F-V4; F-V5. Screenshots: A3 in Arabic, and A4 as an admin.
````

---

## VU4. HR: requirements and review (needs VP2)

````
[FRONTEND RULES]
[FAST UI TESTS]

TASK VU4: spec 4.2 R1, R2, 7.5. Internal app layout and components (not the vendor shell); English only, like the rest of the internal app, but Arabic fields are edited with dir="rtl" inputs.
1. Navigation: under Settings, "Vendor documents" (VENDOR_DOCUMENT_REQUIREMENTS_MANAGE); under Vendors or the HR section VP0 named, "Vendor documents to check" with the waiting count (VENDOR_DOCUMENT_REVIEW).
2. R1 /app/settings/vendor-documents: the two groups and columns of the spec; Add and Edit in a sheet with plain labels; for Person documents a type picker that shows the inherited rules read-only with a link to Document types; remind days as chips with add and remove; "What vendors will see" preview in English and Arabic side by side; reason on save; REQUIREMENT_CHANGED shown with a reload action; history drawer; deactivate with the D5 explanation.
3. R2 /app/vendor-documents: tabs with counts, rows, detail page with the inline file (PDF or image, from the file route), facts, versions, events, Accept (optional expiry correction) and Reject (reason, at least 3 characters).
4. TESTS (one file, 2 tests): F-V6; F-V7 (the vendor side is checked through the API in the same test). Screenshots: R1 with the sheet open, and R2 detail.
````

---

## VU5. Finish 🛑

````
[FRONTEND RULES]
[FAST UI TESTS]

TASK VU5.
1. F-V8: axe (serious and critical) on Home, Tender, Send a CV and Company documents, in English and Arabic, at 390 px; no horizontal page scroll at 390 and 1440 px in both directions. Fix what it finds.
2. RTL check by eye on every vendor page in Arabic at 390 px: mirrored icons, step and chip order, no physical left or right left in the CSS (grep for left, right, ml-, mr-, pl-, pr-, text-left, text-right in vendor files and fix them). List what you fixed.
3. Run the series once: the VU1 to VU5 spec files in one command (this is the only prompt allowed to). Report each ID.
4. Clean-up: no fixture data, no unused vendor components, no console errors on the vendor pages.
5. Screenshots: Tender in Arabic and Company documents in English, at 390 px.
````
🛑 Send me the report.
