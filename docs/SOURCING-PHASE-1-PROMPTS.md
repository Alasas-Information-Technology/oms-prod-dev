# Sourcing phase 1: prompts (21 Nov 2026, revised after SC0)

**SC0 is done** (report received 21 Nov): the file fits. Next: run `sourcing-01-phase-1.sql` (**the revised version**, which adds three encryption columns to the CV file table), then SC1. What changed after SC0 is in spec section 11.

Spec: `SOURCING-PHASE-1-SPEC.md`. SQL: `sourcing-01-phase-1.sql`. Design canvas: "Sourcing Phase 1 Screens" (https://claude.ai/artifact/RwKbcMoJPNwb8uNFKowgQ6).

**Before SC0**, copy into `oms-prod-dev/docs/`:
- `SOURCING-PHASE-1-SPEC.md`;
- `APPROVAL-CONFIG-AND-SETTINGS.md` (its section 6.1 gives the settings API shape that sourcing settings reuse);
- the SQL file, into `docs/sql/`.

Optionally, export the canvas artboards as PNG into `docs/design/sourcing/`, so Codex can look at them.

- **Back end: Antigravity**, prompts SC0 to SC5, in `oms-backend` (SC0 reads both checkouts). Paste BACKEND RULES, then FAST TESTS, then the prompt.
- **Front end: Codex**, prompts SU1 to SU5, in `oms-prod-dev`. Paste FRONTEND RULES, then FAST UI TESTS, then the prompt. (FAST UI TESTS added 23 Nov after SU1 ran for over 1 h 40 min; it wins over rule 10 of the frontend rules.)

The approval configuration series (AC, UI) stays on hold; nothing here depends on it.

## Order

| # | Who | Prompt | Needs | What |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Antigravity | SC0 🛑 | | Read-only audit. Send me the report |
| 2 | You | `sourcing-01` | SC0 says "File sourcing-01 fits: yes" | Tables and columns |
| 3 | Antigravity | SC1 | file | Role, permissions, settings, dev seed (vendors and people), case opening at approval |
| 4 | Antigravity | SC2 | SC1 | Internal read side, eligibility, brief, invite |
| 5 | Codex | SU1 | SC2 | My sourcing, the case page and the invite dialog |
| 6 | Antigravity | SC3 | SC2 | Vendor portal API: answer, upload, duplicates, withdraw, replace |
| 7 | Codex | ~~SU2~~ | | **Replaced (26 Nov) by VU2 in `VENDOR-PORTAL-PROMPTS.md`.** Do not run SU2 |
| 8 | Antigravity | SC4 | SC3 | Jobs (deadline, reminders, retention), extend, batch, close, cancel, reassign, email gate |
| 9 | Antigravity | SC5 🛑 | SC4 | CVs for HR, overview, dev cases, full proof |
| 10 | Codex | SU3 | SC5 | Board actions, CVs tab, overview, reassign |
| 11 | Codex | SU4 | SC5 | Sourcing settings page |
| 12 | Codex | SU5 🛑 | SU4 | Accessibility, 390 px, full UI run, clean-up |

Rows 5 and 6 can run together; so can 7 and 8, and 10 and 11.

---

## BACKEND RULES (Antigravity)

````
BACKEND RULES
1. Source of truth: oms-prod-dev/docs/SOURCING-PHASE-1-SPEC.md. Section 8 is the API contract: paths, field names, shapes, status codes and error codes are frozen. If the code or the database makes the contract impossible, STOP that item, write it under "Contract gaps" in the report with the exact reason, and continue with the rest. Never change the contract on your own: the front end is built by another agent against it.
2. NestJS, Controller -> Service -> Repository. Raw parameterised SQL in repository files only; each query written out in full, never assembled from fragments or concatenated. Follow NESTJS-STRUCTURE-SIMPLIFICATION.md. New code goes in src/modules/sourcing/ (cases, invitations, vendor-portal, candidates, settings, jobs; pure rules in sourcing.rules.ts, working-day maths in working-days.ts, sentences in sourcing.texts.ts). Other modules only through their exported services.
3. Names: no prompt numbers (SC, SU), version words or "phase" in any file, class, table, column, route or test name. Allowed in commit messages and report titles only.
4. Privacy: candidate email and mobile are never stored, logged, returned or put in events in plain text: only HMAC-SHA256 with the key from SOURCING_HASH_KEY (rule R23). No candidate name in any log line or event text. Files are streamed, never logged. Vendor isolation: the vendor id comes from the vendor guard (spec 8.2: the caller's own user record), never from the request; another vendor's ids answer 404.
5. The approval engine's behaviour must not change. The only change near it is in the REQUISITION adapter's completion hook (rule R1), in the same transaction, and the cancel hook (R4).
6. Credentials only from environment variables (E2E_ADMIN_USER, E2E_ADMIN_PASSWORD, E2E_PERSONA_PASSWORD, SOURCING_HASH_KEY, the DB_* settings, ALLOWED_DB_NAMES, mail settings if any). Never write a password, key, token or link with a token into code, docs, reports, logs, test output or commits. Never sign a token in test code: log in through the API. Never print email addresses or employee numbers; users appear as displayName.
7. Database: DIEZ-BUILD-DB, a development database. You never create, alter or drop a table, column, constraint, index, view or trigger: the SQL files are mine and the user runs them. If the schema needs a change, stop and tell me. Data writes only through the application's services, a saved idempotent script with a restore that refuses to run unless DB_NAME() is in ALLOWED_DB_NAMES, or a test that cleans up after itself. Every data write is listed in the report.
8. Test data: tests create their own rows with codes or names starting ZZ_E2E and remove them in a finally block (or use a rolled-back transaction). The DEV seed of spec section 10 is separate, permanent dev data with its own restore script; tests may read it but never change it.
9. Email: nothing is ever sent to a real address. Dev and test addresses end in .test. Until vendor_email_enabled is true and the channel and sender are set, emails are only recorded as EMAIL_SKIPPED_NOT_CONFIGURED.
10. Tests: a feature is done when its spec section 9 tests exist and pass. Show the command and its summary line for every PASS. A test that cannot run is NOT RUN with the reason. A test with a mocked database is MOCKED and not evidence.
11. One commit per prompt: "sourcing: <prompt> <short title>". Do not push, do not amend.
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
4. Time-based rules (deadlines, reminders, retention) are tested with an injected clock, never by waiting.
5. A test running longer than 2 minutes: stop it, report SLOW with what it waited for, move on.
6. A failing test: fix and re-run that test only (-t), not the file.
7. Report: one page; trim output to summary lines.
````

---

## SC0. Audit (read-only) 🛑

````
[BACKEND RULES]
[FAST TESTS]

TASK SC0: READ-ONLY AUDIT for oms-prod-dev/docs/SOURCING-PHASE-1-SPEC.md. Change no code and no data. Read the whole spec first. Answer each point with file paths, line numbers and real query output (counts and codes only; no names, emails or phone numbers). "Not found" is an answer. Print DB_NAME() first.

1. FILE FIT. For sourcing.tbl_Candidates, tbl_Position_Vendors, tbl_Contracts, vendor.tbl_Vendors, requisition.tbl_Requisition_Lines and tbl_Requisition_Positions print every column, check, key, index, trigger and row count. For tbl_Candidates also: rows by status, rows with position_vendor_id set, any CHECK on status. Read docs/sql/sourcing-01-phase-1.sql: does every table and column it expects exist under that name; does any table or column it adds already exist; would anything refuse it? End with "File sourcing-01 fits: yes" or "no, because …".
2. VENDORS TODAY. Count of vendor.tbl_Vendors by is_active and accreditation_status; how many have trade_license_expiry; count of vendor users (UserType VENDOR) per vendor; codes of existing vendors (codes only). Which code reads or writes vendors (the /app/vendors pages and their API).
3. VENDOR PORTAL TODAY. Every /vendor/* page in oms-prod-dev (file, line count) and the data it uses: real API (which endpoint) or fixtures (which file). The vendor login flow and how the token carries vendor_id. The existing vendor-side permission codes and the role vendor users hold.
4. APPROVAL HOOK. The requisition adapter's completion hook: file and function, what it does today (positions, statuses), its transaction. How the route of a requisition is read (column and codes for X, I, L, E). The cancel or withdraw path after approval, if any.
5. NOTIFICATIONS AND EMAIL. How in-app notifications are written today (service, file). The outbox (approval.tbl_Outbox or another): who writes, who sends, which channels exist, how mail is configured (env names only).
6. FILES. The storage service used by the employee documents module: class, file, providers supported, env names, how a file is streamed back, any virus or content checks. Can it store files not tied to an employee?
7. JOBS. How scheduled jobs run today (the SLA job): scheduler, locking, how to add one.
8. SETTINGS. The requisition settings registry and helper (file paths), whether AC1 of the approval-config series ran (it has not been started; confirm), and whether a generic settings helper exists that sourcing settings can reuse.
9. ROLES AND PERMISSIONS. Does a role PROCUREMENT exist? Do any SOURCING_* permissions exist? How roles and permissions are seeded (script, pattern). How a controller declares a permission. The persona seed (file, list of persona codes, how passwords are set) and whether internal users must link to an employee (CK_Users_Identity) and how the persona seed satisfies it.
10. COUNTRIES. Where the list of nationalities/countries lives (table, codes ISO alpha-3 or alpha-2).
11. FRONT END. The navigation config (where items and permissions are defined); components that exist for dialog, toast, table, tabs, file drop/upload, chips; the API client file; globals.css token names; the existing /app/procurement placeholder page.

OUTPUT docs/reports/SC0-report.md: one section per item, then "File sourcing-01 fits", "Contract gaps", "Risks", "Safe to proceed after the file: yes or no". Commit only the report. STOP.
````
🛑 Send me the report. If the file needs a change I send a new version before you run it.

---

## SC1. Role, permissions, settings, dev seed, case opening

````
[BACKEND RULES]
[FAST TESTS]

TASK SC1 (spec sections 0, 1, 3.1, 4, 10). First check file sourcing-01 ran (its final check query); if not, STOP.

1. ROLE AND PERMISSIONS (saved idempotent seed script with restore, using the project's seed pattern from SC0 item 9):
   - Create the permissions SOURCING_MANAGE_OWN, SOURCING_VIEW_ALL, SOURCING_REASSIGN, SOURCING_CV_VIEW, SOURCING_SETTINGS_MANAGE (module "Sourcing", plain descriptions) and VENDOR_SOURCING_RESPOND.
   - The role PROCUREMENT already exists ("Procurement Team"). Do not create or rename it: grant it MANAGE_OWN, VIEW_ALL and REASSIGN.
   - Grant all five internal permissions to the administrator role, SOURCING_CV_VIEW to the HR role the HR persona holds (print which), and VENDOR_SOURCING_RESPOND to the existing VENDOR role.
2. SETTINGS: src/modules/sourcing/settings with a registry exactly as spec section 4 (keys, groups, labels, types, defaults, limits, cross rules; the default brief template of 4.1, placeholder list with sample values). Typed reader with a 30-second cache cleared on save. Endpoints GET/PUT /sourcing/settings and GET /sourcing/settings/history with the shapes of APPROVAL-CONFIG-AND-SETTINGS.md section 6.1 plus the TEMPLATE and INTEGER_LIST types and nulls (spec 8.1). Revision = hex of MAX(row_ver). Template validation: unknown placeholders listed by name. Tests B-19.
3. DEV SEED (saved idempotent script scripts/sourcing/dev-seed with restore, ALLOWED_DB_NAMES guard), spec section 10 exactly: 9 vendors DEV-V01..V09 with the accreditation and licence dates relative to today, plausible DEV licence and TRN numbers, .test contact emails; for V01, V02, V04 and V06 a few vendor.tbl_Vendor_Service_Charges rows for the current fiscal year (any existing grade benefit rows; if none exist, skip and say so); vendor users as listed (UserType VENDOR, vendor_id set, .test emails, password from E2E_PERSONA_PASSWORD through the same credential path scripts/setup-df-personas.ts uses, the VENDOR role); internal people: do NOT rename or create anyone. From the 16 personas of setup-df-personas.ts pick two who can raise requisitions and give them the PROCUREMENT role, pick a third requester who stays without it (for R3), and record the choice in docs/evidence/sourcing/personas.md (usernames and display names only). Never touch non-DEV rows except adding these role assignments. Print what was created (codes and display names, no emails).
3b. PASSWORD FALLBACK: scripts/setup-df-personas.ts falls back to a fixed password when E2E_PERSONA_PASSWORD is unset. Remove the fallback: the script stops with a clear message instead. Check the repository for any other copy of that password (code, docs, SEEDED_USERS_CREDENTIALS.md) and replace it with "set from E2E_PERSONA_PASSWORD". List the files changed.
4. CASE OPENING (R1 to R4): in the requisition adapter's completion hook, in the same transaction, open one case per line for routes X, I, L, E; owner = requester; event CASE_OPENED; in-app notification (spec 7). R3 when the owner lacks SOURCING_MANAGE_OWN. R4 as the service method cancelForRequisition (no post-approval cancel exists; do not build one).
5. TESTS: B-1, B-2, B-19 (B-1 uses one HTTP chain: a ZZ_E2E route X request driven to final approval with the existing fixture helpers, and a route F one).
````

---

## SC2. Internal read side, eligibility, brief, invite

````
[BACKEND RULES]
[FAST TESTS]

TASK SC2 (spec 2, 3.2, 3.3, 6.2 S1 to S3, 8.1 first five endpoints).

0. FIXES FROM THE SC1 REVIEW (do these first, in their own commit "sourcing: SC1 fixes"):
   a) Settings errors must follow the contract (APPROVAL-CONFIG-AND-SETTINGS.md 6.1): every validation problem is returned together as 422 SETTINGS_INVALID with details.errors [{ key, code, message }]. Codes are OUT_OF_RANGE, NOT_A_NUMBER, PATTERN, NOT_IN_LIST, UNKNOWN_KEY and CROSS_RULE, plus UNKNOWN_PLACEHOLDER and TOO_SHORT for the template. The template's message names the unknown placeholders. The SC1 codes (UNKNOWN_TEMPLATE_PLACEHOLDERS, CROSS_RULE_WINDOW_VIOLATION, CROSS_RULE_CV_LIMIT_VIOLATION, VENDOR_EMAIL_REQUIRES_CHANNEL_AND_SENDER) become entries in details.errors. A missing or short reason gives 400 REASON_REQUIRED, not a bare BadRequestException. A stale revision gives 409 SETTINGS_CHANGED with details.revision. Values equal to the current ones give 200 with saved [] and write nothing. Update the B-19 tests to assert these exact codes, and add one test sending three bad values that expects three errors in one response, and one test with a stale revision.
   b) Permissions on settings: GET /sourcing/settings and GET /sourcing/settings/history need SOURCING_SETTINGS_MANAGE or SOURCING_VIEW_ALL. canManage is true only with SOURCING_SETTINGS_MANAGE. PUT stays SOURCING_SETTINGS_MANAGE.
   c) Settings rows written by the SC1 tests: print every row of sourcing.tbl_Sourcing_Settings against its registry default. If any value differs, put it back to the default with one PUT (reason "Reset after SC1 tests"). From now on, settings tests run in a rolled-back transaction. History rows already written stay: the table is append-only.
   d) The SC1 report printed email addresses. Edit docs/reports/SC1-report.md and docs/evidence/sourcing/personas.md so people show as display names and usernames without the domain. Reports from now on follow backend rule 6.
   e) State the tsc --noEmit counts (start and end) and the commit hash of SC1, which the SC1 report left out.

1. working-days.ts: addWorkingDays(dateInDubai, n) and deadlineFor(invitedAtUtc, n) per R10 (Monday to Friday, 23:59:59.000 Asia/Dubai, stored UTC); workingDaysLeftText(now, deadline) ("Ends today", "1 working day left", "n working days left", "Ended"). Unit tests incl. B-4.
2. sourcing.texts.ts: every server sentence the contract returns (stageText, summaryText, nextAction labels, statusText, deadlineText, event texts, eligibility reasons, duplicate basis texts). Unit tests for each.
3. ENDPOINTS: GET /sourcing/cases, GET /sourcing/cases/:id, GET /sourcing/cases/:id/events, GET /sourcing/cases/:id/eligible-vendors, POST /sourcing/cases/:id/brief-preview, POST /sourcing/cases/:id/invitations, exactly as 8.1. Access: owner, or SOURCING_VIEW_ALL for reads; owner only for writes (VIEW_ALL holders who are not the owner may read, not invite). Eligibility per R5 to R7 against the deadline the given windowDays produces. Invite per R8 to R14, one transaction, with the email gate (rule 9). The board, counts and next action computed in SQL, not per row.
4. TESTS: B-3, B-4, B-5.
````

---

## SC3. Vendor portal API

````
[BACKEND RULES]
[FAST TESTS]

TASK SC3 (spec 3.7, 8.2). Controller under /vendor/sourcing, vendor users only.

0. VENDOR GUARD (spec 8.2): resolves vendor_id from auth.tbl_Users for the token's userId (UserType VENDOR, active), 60-second per-user cache cleared on deactivation, 403 NOT_A_VENDOR_USER / VENDOR_INACTIVE. Every vendor route uses it; nothing reads a vendor id from the request. countries.ts: the ISO 3166-1 alpha-3 list with English names (source noted in the file), used for validation and for the nationalities list in the detail response.

1. Invitations list and detail (brief rendered from the template with the invitation's values; masking rule M2: assert in a test that the detail JSON contains none of: budget, cost, funding, approver, requester name).
2. Accept, decline (R20).
3. Upload (R21 to R24, R27): multipart; file checks by content type AND magic bytes (PDF %PDF; DOCX zip with word/document.xml; DOC only if the setting allows it); refuse encrypted PDFs and macro-enabled documents; size limit; store through the entity-agnostic FileStorage layer with the same envelope encryption as employee documents (reuse its encrypt and decrypt functions; do not copy them) into sourcing.tbl_Candidate_Files (provider in upper case, plus encryption_key_id, encryption_alg, plaintext_size_bytes) (container "sourcing-cvs", key = case/candidate uuid, never the original name); normalise and hash email and mobile (SOURCING_HASH_KEY must be 64 hex characters; the module refuses to start otherwise); name_key normalising as R24; duplicate checks inside the transaction with UPDLOCK on the case row so two parallel uploads cannot both pass; candidate_ref from case.candidate_seq.
4. Withdraw and replace (R25, R26), files, submissions list.
5. Rate limit 30 uploads per vendor user per 10 minutes (429).
6. TESTS: B-6, B-7, B-8, B-9, B-10, B-16. B-7 queries the candidate row and the events table and asserts the plain email and mobile appear nowhere.
````

---

## SC4. Jobs, extend, batch, close, cancel, reassign

````
[BACKEND RULES]
[FAST TESTS]

TASK SC4 (spec 2.1, 3.4, 3.5, 3.6, 3.8, 3.9, 7).

1. One scheduled job "sourcing-deadlines" every 15 minutes with an application lock (sp_getapplock or the project's pattern from SC0 item 7): R17 and R18. One daily job "sourcing-retention": R28 with the dry-run behaviour. Both take an injectable clock.
2. Endpoints: POST /sourcing/cases/:id/batches, /extend, /close, /cancel, /reassign, GET /sourcing/lookup/procurement-users, as 8.1.
3. Notifications for every row of spec section 7 (in-app). Email: a VendorMailer interface with only the `none` implementation (spec R13): events EMAIL_SKIPPED_NOT_CONFIGURED or EMAIL_SKIPPED_NO_SENDER. Do not build an SMTP or Graph sender.
4. Case status recomputation in one function used by the job, close, cancel, batch and invite.
5. TESTS: B-11, B-12, B-13, B-14, B-17, B-18, B-20.
````

---

## SC5. CVs, overview, dev cases, proof 🛑

````
[BACKEND RULES]
[FAST TESTS]

TASK SC5 (spec 1 M1, 6.2 S4 and S5, 8.1 candidates and overview, 10 cases).

1. GET /sourcing/cases/:id/candidates and GET /sourcing/candidates/:id/file with M1 exactly (vendor null unless VIEW_ALL and CV_VIEW; event CV_DOWNLOADED; 410 when purged).
2. GET /sourcing/overview with both tables computed in SQL (last 90 days for the vendor table).
3. DEV CASES (extend scripts/sourcing/dev-seed): three approved requisitions on routes X, I and E through the existing fixture helpers, owned by Aisha Rahman (two) and Lina Farouk (one), giving cases in TO_INVITE, COLLECTING (3 vendors invited, one declined with NO_CAPACITY, 7 CVs uploaded through the vendor service as the DEV vendor users, including one cross-vendor email duplicate and one name-and-nationality duplicate) and CVS_RECEIVED. CV files are generated one-page PDFs titled "Development CV – not a real person". Candidate names invented and plausible.
4. TESTS: B-15. Then run, once each, every sourcing test file and the requisition approval test files, and print their summary lines.
5. Write docs/api/sourcing.http with one example per endpoint (variables for tokens, never real ones).
6. Report: every endpoint of spec 8 with "built, matches the contract" or the gap; the dev seed counts. STOP.
````
🛑 Send me the report before SU3.

---

## FRONTEND RULES (Codex)

````
FRONTEND RULES (read all of this before you start)
PROJECT. DIEZ Outsource Management System (OMS). Next.js app in this repository (oms-prod-dev). The back end is a separate NestJS service (oms-backend) built by another agent; you do not change it. Spec: docs/SOURCING-PHASE-1-SPEC.md. Sections 1 to 3 are the rules, section 6 the screens, section 7 the notifications, section 8 the API contract you code against, section 9 the test IDs. Settings pages follow docs/APPROVAL-CONFIG-AND-SETTINGS.md section 3.8. If docs/design/sourcing/ has images of the design, match them; the spec wins where they differ.

1. The contract is fixed. Type it once in lib/sourcing/types.ts from section 8 and call it through one client file (lib/sourcing/api.ts) built on the app's existing API client (find it; no second HTTP layer). If the running back end answers differently, do not adapt the UI to it: write it under "Contract gaps" in the report with the request and the real response (no tokens) and continue.
2. Server sentences: stage, summary, deadline, status, reasons, event texts and next-action labels come from the API. Never compose them in the browser. The only copy you write is the fixed copy in spec section 6, word for word.
3. Masking: never show a CV (name, fields or file) next to its vendor unless the API returned the vendor for it. Never show anything about other vendors, the budget or the requester on vendor portal pages.
4. No mock data in the app, no placeholder people, no hard-coded vendors, statuses or settings values. Remove the fixture data the vendor portal pages use today for the parts this work makes real, and list what you removed.
5. Theme: colours, spacing, radius and fonts only from the existing tokens in globals.css and the setup that uses them. No new colours, no hex values. Reuse the existing components (dialog, toast, table, tabs, chips, buttons, file input) and say which; build a new shared component only when none exists. The vendor portal keeps its own layout (VendorHeader, VendorSidebar).
6. The collection board's CV slots are the one distinctive element: a row of small squares per vendor (filled = sent, outlined = free, muted when closed), always with the text "n of N CVs" beside it and an accessible name "n of N CVs". Everything else stays plain.
6b. Contrast: --primary (#4AB7B6) and --warning (#ED6C02) are too light for text or small marks on white. Use the dark tonal tokens (--primary-dark and the darker semantic shades, or text-primary on a tint background) for text, chips and filled slots, so that text reaches 4.5:1 and filled slots 3:1 against --surface. Check with the axe run.
7. Accessibility: controls at least 44 px; colour never the only signal (every chip has words); keyboard operable with visible focus; dialogs trap focus, return it to the trigger, and ask before closing with unsaved input; live regions for upload results and toasts; prefers-reduced-motion respected. 390 px and 1440 px with no horizontal page scroll (wide tables scroll inside their own box).
8. Words: sentence case, no all-caps labels. Dates as "Thu 27 Nov" and times as "23:59 Dubai time".
9. Credentials only from environment variables: E2E_ADMIN_USER, E2E_ADMIN_PASSWORD, E2E_PERSONA_PASSWORD (for the dev personas listed in docs/evidence/sourcing/personas.md by SC1, the HR persona, and the DEV vendor users), and the API base URL variable the project already uses. Never write a password, token or tokened link into code, tests, screenshots, reports or commits. Log in through the API in test setup.
10. Tests: Playwright, Chromium, 1440 px unless the prompt says 390 px. Set data up through the API: create your own ZZ_E2E case by calling the back end's test helper only if one is documented in docs/api/sourcing.http; otherwise use the DEV seed cases read-only and create invitations and CVs through the API on the TO_INVITE dev case, then restore it with the API (cancel is not a restore: if no restore exists, write NOT RUN and say why). Write tests only for the IDs a prompt lists; run only your new or changed test files; over 2 minutes is SLOW; on failure re-run only that test. At most 4 screenshots per prompt under docs/evidence/sourcing/.
11. The project's type check and lint for the files you changed, before and after (zero errors in those files; state the totals).
12. One commit per prompt: "sourcing-ui: <prompt> <short title>". Do not push, do not amend. No prompt numbers in names.
13. Report docs/reports/<prompt>-report.md, one page: built, files, components reused, test table (PASS, FAIL, SLOW, NOT RUN), commands with summary lines, Contract gaps, Differences, open questions, commit hash.
14. HOW TO WORK: solve problems inside the item. Stop only for a missing environment variable, a back end that is not running (say what you tried), or a contract gap that blocks the item; continue with the rest.
````

## FAST UI TESTS (Codex)

````
FAST UI TESTS (on top of the frontend rules; where they differ, this block wins)
Time budget: the whole test step of a prompt takes at most 10 minutes. Code first, tests last.
1. One Playwright spec file per prompt, holding at most 2 tests (the IDs the prompt lists, merged where they share setup). No other new tests, and no component tests unless the prompt asks for them.
2. Run exactly: npx playwright test <that file> --project=chromium --workers=1 --retries=0 --trace=off --reporter=line. Never run the whole suite, other browsers, or other files (SU5 alone runs the series once).
3. Reuse one running app: start the dev server once before testing (or use the one already running), with reuseExistingServer true. Never start a server per test or per file. Before the run, open each page you test once, so Next.js has compiled it.
4. Log in once per run through the API in a global setup, saved as storageState and reused by every test. Never log in through the login page.
5. Set data up through the API, in the test's own beforeAll. No clicking through other screens to prepare data. No waiting for scheduled jobs.
6. No page.waitForTimeout above 500 ms. Wait for a role, text or network response with expect(...).toBeVisible() or waitForResponse. Default timeouts: 15 s per expect, 60 s per test. A test that hits 60 s is SLOW: stop, record it, move on.
7. On failure, fix and re-run that one test with -g "<ID>", at most twice. After that, mark it FAIL with the error and move on. Never re-run the passing ones.
8. Screenshots are taken inside the same tests (page.screenshot). At most 2 per prompt, no separate screenshot runs.
9. Type check and lint only the files you changed (eslint <files>; tsc --noEmit once at the end). Do not run the full lint before you start; record the count from the end run only.
10. Accessibility (axe) and 390 px checks only in SU5.
11. If you are already over budget: stop testing, commit the code, and write the report with what ran (PASS, FAIL, SLOW, NOT RUN).
````

---

## SU1. My sourcing, case page, invite dialog (needs SC2)

````
[FRONTEND RULES]

TASK SU1: spec 6.1, 6.2 S1 to S3, 8.1 (cases, case, events, eligible-vendors, brief-preview, invitations).
1. Navigation: a "Sourcing" item (permission SOURCING_MANAGE_OWN or SOURCING_VIEW_ALL) with My sourcing; Overview shown with SOURCING_VIEW_ALL (page in SU3). Replace the /app/procurement placeholder with a redirect to /app/sourcing and say so.
2. /app/sourcing (S1): tabs with counts from the API, the table, next-action buttons, the empty-state sentence of 6.2, pagination.
3. /app/sourcing/[caseId] (S2): header facts, stage list, summary sentence, tabs Vendors and Activity (CVs tab added in SU3), the collection board with the CV slots (rule 6), board actions shown from permissions (Invite works now; Extend, Ask for another batch and Close are visible but wired in SU3; until then they are not rendered), duplicates panel, activity list with paging.
4. Invite dialog (S3): search, "Can be invited" with checkboxes and info, collapsible "Can't be invited" with reasons, window and CV limit inputs with limits from case.settings, live deadline sentence from eligible-vendors (re-fetch when windowDays changes, debounced 400 ms), message with counter, single-source reason when exactly one vendor will be invited, "What vendors will see" from brief-preview (short form plus "Show the full brief"), primary "Invite n vendors", toast "Invited n vendors.", errors in words on the right fields. Full screen at 390 px.
5. TESTS (one file, 2 tests): F-1 (My sourcing opens on the right tab with counts); F-2 (invite 2 vendors from the TO_INVITE dev case and see both on the board). Screenshots: the board, and the invite dialog.
````

---

## SU2. Vendor portal made real (needs SC3)

> **Replaced on 26 Nov 2026 by VU2 of `VENDOR-PORTAL-PROMPTS.md`** (the redesigned, mobile-first, English and Arabic portal). Do not run SU2. Its test F-4 is covered by F-V2.

````
[FRONTEND RULES]

TASK SU2: spec 6.3 V1 to V3, 8.2.
1. /vendor/requisitions (V1): tabs Open, Answered, Closed with counts; rows as 6.3; remove the fixture data for this page.
2. /vendor/requisitions/[id] (V2; id = invitation id): brief text, status line with the deadline in words and date, Accept / Decline (dialog with reason list from the API and text for OTHER), upload form with the fields and help texts of 6.3 (file drop and file input both; client checks of type and size before sending; the server decides), "n of N sent. m left.", My CVs with Withdraw (confirm) and Replace (same form in a dialog, pre-filled with the name and nationality, email and mobile empty), every error code shown as its sentence ("This candidate is already in your submissions for this role.", "The deadline has passed.", "You have sent the most CVs this batch allows.", file reasons in words), after-deadline state with controls disabled and the reason as text. Full width form at 390 px.
3. /vendor/submissions and /history (V3) on the real list.
4. Keep VendorHeader and VendorSidebar; keep the interview and onboarding pages untouched.
5. TESTS (one file, 1 test): F-4 (accept, upload 2 CVs, withdraw one, see the duplicate message). F-5 moves to SU5. Screenshots: V2 with the duplicate error, and V1.
````

---

## SU3. Board actions, CVs, overview (needs SC5)

````
[FRONTEND RULES]

TASK SU3: spec 6.2 S2 actions, S4, S5; 8.1 batches, extend, close, cancel, reassign, candidates, files, overview, procurement-users.
1. Board actions: Extend (one vendor from the row menu or all open; working days input; the latest allowed date from a 422 shown in words; reason), Ask for another batch (choose vendors that were invited before; window and limit), Close collection (confirm sentence of 6.2), Cancel case (reason; from the header menu), Reassign (search procurement users; reason). Every action refreshes the case from the response.
2. CVs tab (S5): only when permissions.canViewCvs; table of candidates; vendor column only when the API returns vendor; file download link; purged files shown as "File deleted under the retention rule".
3. /app/sourcing/overview (S4): filters, cases table with the "No Procurement role" chip, vendor response table, Reassign.
4. TESTS (one file, 2 tests): F-3 (extend one vendor, then close collection); F-7 (HR sees the CVs tab without a vendor column). F-6 moves to SU5. Screenshots: the overview, and the CVs tab as HR.
````

---

## SU4. Sourcing settings page (needs SC5)

````
[FRONTEND RULES]

TASK SU4: spec 4, 6.2 S6; settings API (8.1, shapes of APPROVAL-CONFIG-AND-SETTINGS.md 6.1, plus TEMPLATE and INTEGER_LIST).
1. /app/settings/sourcing with SOURCING_SETTINGS_MANAGE (read-only view for others with SOURCING_VIEW_ALL): groups from the API, rows by type, empty values shown as "Keep" for retention and "Not set" for email, the save bar, review dialog with a reason, 409 and 422 handling, history dialog, leave-page guard. If the requisition settings page already has reusable pieces, reuse them and say so; otherwise build the page so that the requisition settings page can reuse it later.
2. TEMPLATE editor: a textarea with the placeholder list (click to insert at the cursor), a live preview using the sample values from the API, unknown placeholders flagged from the 422.
3. INTEGER_LIST editor for reminder hours (add, remove, at most maxItems).
4. A note under the email group: "Vendor email is off until a channel and a sender address are set."
5. TESTS (one file, 1 test): F-8. Screenshots: the template preview, and the review dialog.
````

---

## SU5. Finish 🛑

````
[FRONTEND RULES]

TASK SU5: FINISH.
NOTE (26 Nov): the vendor portal pages are now built by the VU series of VENDOR-PORTAL-PROMPTS.md. Leave out V1, V2, F-5 and the vendor upload form below; VU5 covers them.
1. axe through Playwright on S1, S2 (with a dialog open), S4, the settings page, V1 and V2. Fix serious and critical issues; list the rest.
2. 390 px and 1440 px: no horizontal page scroll on every screen of this series.
3. prefers-reduced-motion: no animation.
4. Write F-5, F-6 and F-9 now: three short tests. F-9 covers keyboard use and 390 px on the invite dialog and the vendor upload form. Then run every test file of this series once (about 9 tests, chromium, one worker, a 20-minute budget) and print each summary line.
5. Remove leftover fixture data and dead components of the old vendor portal requisition and submission pages and the procurement placeholder; type check and lint at zero errors for every file touched.
6. Report with the F table, the accessibility results and open Contract gaps. STOP.
````
🛑 Send me the SC5 and SU5 reports together.