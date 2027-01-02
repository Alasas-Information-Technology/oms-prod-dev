# Email studio: build runbook (30 Dec 2026)

Spec: `EMAIL-STUDIO-30-DEC.md`. SQL:
- `mail-01-studio.sql`;
- `qa-05-e2e-purge-v5.sql` (dev only; never on production).

## Before the first paste (you)

1. Copy into `docs/` of both repos: this runbook and `EMAIL-STUDIO-30-DEC.md`. Copy both SQL files into `oms-backend/docs/sql/`. Commit.
2. Before EM8: put `mail-02-hr-permissions.sql` in `oms-backend/docs/sql/`, and work on `v5-requisition` (back end) and `Page-cleanup-and-grouping-v1` (front end), never `festival-themes`.
3. Finish first whatever is running in these folders. Today that's FT4, the New Year theme, which is due today. One Antigravity conversation at a time.
4. For EM2's live sender check later (not needed before):
   - SMTP: host, port, user, and the password in an environment variable;
   - Microsoft 365: tenant id, app id, mailbox, and the client secret in an environment variable, plus the app permission Mail.Send for that mailbox (DIEZ IT grants it).

## The line (same every time, in a new conversation)

````
Read docs/EMAIL-STUDIO-RUNBOOK.md. Do the first task in its order table whose report doesn't have all three: PASS on its first line, the line "Run from docs/EMAIL-STUDIO-RUNBOOK.md" on its second line, and every REQUIRED EVIDENCE line of that task with real values. Do that one task, following the RULES in this file, write its report with those first two lines, then stop. If all have them, reply "Email studio built and proven".
````

## Order

| # | Task | What |
| :--- | :--- | :--- |
| 1 | EM0 | Read-only: every email the app sends today, how, with what wording and values |
| 2 | EM1 | The SQL; the mail service, outbox, dispatcher, renderer, cleaning, registry with today's wording; every send moved onto it; the test allowlist; the log |
| 3 | EM2 | Senders: SMTP and Microsoft 365, routes, test connection, send test, health |
| 4 | EM3 | Templates, versions, variants, languages, layouts, assets, preview, test send, history and roll back (API) |
| 5 | EM4 | The studio screens: both editors, preview, layouts, senders, log, settings |
| 6 | EM5 | James's wording editor and log |
| 7 | EM6 | Broadcasts |
| 8 | EM7 | The proofs |
| 9 | EM8 | HR version, back end: EMAIL_MANAGE, plain labels, the map, autosave, change check (spec section 9) |
| 10 | EM9 | HR version, screens: map, visual editor, brand and look, announcements (the canvas "Email studio for HR") |
| 11 | EM10 | HR version proofs, with an HR test user |

## RULES

- **Same base rules:** the RULES of `docs/ADMIN-HIERARCHY-RUNBOOK.md` apply word for word:
  - real back end, no mocks of our own API;
  - clean-up only through the purge;
  - commit before you report;
  - the push check and baseline;
  - permissions, not role names;
  - "Evidence means it ran";
  - restart the servers yourself.
- **Schema:** only the author's files, exactly as written:
  - `mail-01-studio.sql`, in EM1 step 0;
  - `mail-02-hr-permissions.sql`, in EM8 step 0;
  - `mail-03-test-cleanup.sql`, run by the owner before EM10's second run (dev only);
  - `qa-05-e2e-purge-v5.sql`, in EM1 step 0, after mail-01, on DIEZ-BUILD-DB only.
- **Test data:** names start ZZ_E2E: template codes, layout codes, sender names, broadcast titles, users. Never give a real template a ZZ_E2E layout or route a real category to a ZZ_E2E sender: the purge would take the real row with it. A test that changes a real template, route or setting puts it back exactly, read first and restored by service.
- **Never change a real email or the real look (added 30 Dec, after EM10):** tests make live only ZZ_E2E emails and ZZ_E2E layouts. A first-time job on a real email (its wording, the look of all emails) stops before "Make it live" / "Use this look for all emails"; the same action is then proven on a ZZ_E2E copy. A real email or layout with a version made by a test user is a FAIL.
- **External services are the only thing you may fake:** a local fake SMTP server and a local fake Graph endpoint, in tests only, never in the app.
- **No mail to real people:** never send to an address that doesn't end in `.test`, on any environment, while building or testing.
- **Packages:** you may add only these, each pinned to an exact version at least two weeks old, and only if the project doesn't already have one that does the job (say which you used):
  - back end: `nodemailer`, `@azure/msal-node`, `handlebars`, `juice`, `sanitize-html`, `html-to-text`;
  - front end: `@uiw/react-codemirror` with `@codemirror/lang-html`, and `@dnd-kit/core` with `@dnd-kit/sortable`.
- **Branches:** back end on `v5-requisition`, front end on `Page-cleanup-and-grouping-v1`. Print `git branch --show-current` for both at the start of every task, and stop if either is different.
- **Secrets:** a password or client secret never goes into the database, an API response, a log, a report or a commit. Senders store the variable's name only.

## EM0. Every email today (read-only)

````
TASK EM0. RULES apply. Change nothing; write docs/reports/EM0-report.md. Read the spec, sections 1 and 2.
For every place in oms-backend (and kscr_cv_scorer, if it sends mail) that sends an email or would send one, one row with:
- file:line;
- the trigger (what makes it send);
- the recipients;
- the category you'd give it;
- whether it's a security email (code, invitation, reset);
- the subject and body as the code has them today (exact text; placeholders shown as {{name}});
- the values it puts in (the variable names, and which are links or codes);
- the language(s);
- how it sends today (VendorMailer none, nodemailer, a log, a mail sink, nothing);
- what happens when there's no sender.
Also:
- the mail environment variables in use;
- how the dev mail sink works, if there is one;
- where a user's language preference is stored (vendor portal, internal users);
- the existing encryption helper for the outbox payload;
- the job scheduler with locking;
- the vendor group and org-unit lookups the variant choice needs;
- which of the packages in RULES are already installed, and at which versions.
REQUIRED EVIDENCE:
  EMAILS: <n> (one table row each, as above)
  SENDING TODAY: <how, per path>
  SECURITY EMAILS: <codes>
  LANGUAGE PREFERENCE: <where, for vendors and internal users>
  PACKAGES PRESENT: <name@version, or none>
````

## EM1. The mail service

````
TASK EM1. RULES apply. Read spec sections 1 to 3 and the EM0 report (PASS).
0. Run docs/sql/mail-01-studio.sql, then docs/sql/qa-05-e2e-purge-v5.sql, exactly as written. Grids into the report.
1. The registry: one entry per email of EM0, as spec section 3. Its code default is today's exact wording, as blocks plus plain text, and Arabic where the app has it today. Sync it to mail.tbl_Template at start-up: add new rows, never overwrite or delete.
2. MailService:
   - send(), queuing the message and the encrypted outbox row in the caller's transaction;
   - the variant and language choice at queue time (spec 2, step 2);
   - canSend(category);
   - the skip reasons in words.
   The dispatcher job (every 30 s, locked): render with the layout, inline the CSS, embed images (CID), clean (spec 3), send through the sender (EM2 adds SMTP and Graph; until then, the dev transport EM0 found), retries, then delete the outbox row.
3. Move every send site EM0 listed onto MailService. Remove the old ways (VendorMailer becomes a thin call to it). Keep INTAKE_NO_MAIL_SENDER working through canSend.
4. The test allowlist (spec E9) as a platform setting, default ".test". Log retention (180 days) and the outbox clean-up go into the retention job.
5. Tests: EM-T1, EM-T2, EM-T3, EM-T5 (with code defaults and ZZ_E2E variants), EM-T6, EM-T8.
REQUIRED EVIDENCE:
  SQL: mail-01-studio.sql grids (11 tables, 3 permissions); qa-05 REPORT
  REGISTRY: <n> templates synced (codes listed); security templates = <codes>
  SEND SITES MOVED: <n> of <n> (file:line → template code); old send paths left = 0
  SAME WORDING: <n> of <n> emails render the same subject and text as before
  NOTHING PERSONAL STORED: codes and links found in mail tables and logs = 0; outbox rows after send = 0
  CLEANING: script, onerror, javascript:, iframe, svg removed = yes; HTML in a value shown as text = yes
  VARIANTS: one line per EM-T5 case with the chosen variant
  SKIPS: disabled → <status>; security can't be disabled → <error>; no sender → <status>; jamesok@diez.ae on dev → SKIPPED_NOT_ALLOWED
  RETRIES: 5 then FAILED = yes; two dispatchers at once, sent once = yes
  INTAKE: tests passed; F-IK1..F-IK4 PASS
  ROUTE CHANGES: <list> (baseline updated)
  PRE-PUSH: pnpm run verify:structure passes = yes
  COMMIT: <hash(es)>
  POST-PURGE REPORT: No test data found
````

## EM2. Senders

````
TASK EM2. RULES apply. Read spec section 5.
1. SMTP (nodemailer) and Microsoft 365 Graph (token through @azure/msal-node with the client credentials; send through POST /users/{mailbox}/sendMail) transports.
2. API (PLATFORM_EMAIL_MANAGE):
   - senders: list, add, change, switch off, set default;
   - test connection, storing the result and time;
   - send test, to the caller's own address only, at most 10 an hour, subject starting "[Test]";
   - routes per category;
   - the DNS checklist for the from-address domain (SPF, DKIM and DMARC records read with a DNS lookup).
   Each change records who and when.
3. Secrets: read from the environment variable the sender names. A missing variable is a test-connection failure in words ("The variable MAIL_SMTP_PASSWORD isn't set on this server"). The value is never returned or logged.
4. The platform dashboard's mail health uses the default sender's last test, plus the failures in the last 24 hours.
5. Tests: EM-T7 (a local fake SMTP server and a local fake Graph endpoint). If the author has set real SMTP or Graph variables, also a real test connection; otherwise write "real sender: not configured" (that line alone doesn't make the task FAIL).
REQUIRED EVIDENCE:
  SMTP: fake server received from, reply-to, subject and CID images = yes
  GRAPH: fake endpoint called with mailbox <masked> and the message = yes
  SECRET: in API responses = 0; in logs = 0; missing variable message = "<text>"
  ROUTES: category <x> → sender <y> used = yes; no route → default = yes
  SEND TEST: to own address only = yes; 11th in an hour refused = yes
  REAL SENDER: <connected / not configured>
  ROUTE CHANGES: <list> (baseline updated)
  COMMIT: <hash(es)>
  POST-PURGE REPORT: No test data found
````

## EM3. Templates, layouts and assets (API)

````
TASK EM3. RULES apply. Read spec sections 3 and 4.
1. API (PLATFORM_EMAIL_MANAGE unless marked):
   - templates: list (with variants, languages, published version, last change, on/off) and detail;
   - drafts: create from the published version or the code default, save (blocks or HTML), switch blocks to HTML (one way, with a confirm flag);
   - publish (change note; required-variable and unknown-placeholder checks; old version archived);
   - history with a diff, roll back, reset to app default;
   - variants: add, change, switch off, priority;
   - on/off (never for security templates);
   - preview: rendered HTML and text for a draft or version, with sample values;
   - send test to me;
   - broadcast templates: create and delete (when unused).
   Layouts: the same set (with the {{{content}}} check). Assets: upload (type and size checked, stored in file storage, container mail-assets), list, switch off.
   EMAIL_TEMPLATE_EDIT may do: list and detail of SYSTEM templates; drafts in BLOCKS mode only, changing text, headings, button labels and subject (no new block types, no raw HTML, no image change); publish and history for them. Everything else is 403 for that permission.
2. Each save and publish records who and when; each publish writes the change note.
3. Tests: EM-T4, EM-T5 (now with published ZZ_E2E variants), the EMAIL_TEMPLATE_EDIT limits of EM-T9 (API), Arabic preview with dir="rtl".
REQUIRED EVIDENCE:
  PUBLISH CHECKS: missing required variable → "<message>"; unknown placeholder → "<message>"
  FROZEN: change of a published version → "<trigger message>"
  ROLL BACK: archived version published again = yes; history shows who and note = yes
  VARIANTS LIVE: <one line per case>
  EDIT-ONLY PERMISSION: allowed <list>; refused <list with codes>
  ARABIC: preview dir="rtl" lang="ar" = yes; falls back to English when missing = yes
  ROUTE CHANGES: <list> (baseline updated)
  COMMIT: <hash(es)>
  POST-PURGE REPORT: No test data found
````

## EM4. The studio screens

````
TASK EM4. RULES apply, plus the FRONTEND RULES of docs/VENDOR-PORTAL-PROMPTS.md (tokens only, existing components, 44 px controls, keyboard, 390 and 1440 px, axe). Read spec section 7.
1. Platform › Email:
   - Overview, Templates, Settings;
   - the template editor:
     - block editor: drag to reorder with @dnd-kit, with keyboard reordering too; variable chips from the template's variables;
     - HTML editor (CodeMirror);
     - the live preview in a sandboxed iframe (no scripts) at desktop and phone width, English or Arabic, with editable sample values;
     - the cleaning list ("Removed: 1 script, 1 onerror attribute");
     - publish with a note, history with diff and roll back, reset to app default, the blocks-to-HTML warning;
   - Layouts with the branding form; Assets; Senders with test buttons and the DNS checklist;
   - Delivery log with filters and detail.
   Menu items appear only with PLATFORM_EMAIL_MANAGE; anyone else gets 404 on these pages.
2. Words: sentence case; skip reasons and errors from the API, in words.
3. Playwright, real back end, ZZ_E2E data:
   - build a ZZ_E2E template in blocks, preview, publish, switch to HTML, edit, preview, publish;
   - roll back;
   - send test to me (to a .test address, checked in the fake SMTP server);
   - an Arabic version in preview.
   Screenshots at 1440 and 390 px; axe.
REQUIRED EVIDENCE:
  FLOW: blocks → publish → HTML → publish → roll back = yes; test email received in the fake SMTP = yes
  PREVIEW: sandboxed (no allow-scripts) = yes; Arabic right to left = yes
  RANK 10: Platform › Email pages → 404 on <n> of <n>
  SCREENS: <paths: overview, templates, editor blocks, editor HTML, layout, senders, log> at 1440 and 390
  AXE: 0 serious, 0 critical · LINT: 0 errors
  COMMIT: <hash(es)>
  POST-PURGE REPORT: No test data found
````

## EM5. James's wording editor

````
TASK EM5. RULES apply, plus the same FRONTEND RULES. Read spec sections 1 (E6) and 7.
1. Administration › Email wording (EMAIL_TEMPLATE_EDIT):
   - the system templates;
   - the block editor with only text, headings, button labels and subject editable;
   - preview, send test to me, publish with a note;
   - HTML-mode templates show the subject as editable and the body as "Edited in HTML by the platform owner".
2. Administration › Email log (EMAIL_LOG_VIEW), read-only with masked addresses.
3. The platform owner's template list and history show "Published by <name>" for James's changes.
4. Playwright, real back end, as a rank-10 ZZ_E2E user with these permissions: edit a ZZ_E2E system-like template's text, publish, see it in the log after a test send. As the platform owner: see "Published by", roll it back. As the rank-10 user: the HTML editor, senders, layouts, variants, on/off and broadcasts aren't reachable (UI absent, API 403, platform pages 404).
REQUIRED EVIDENCE:
  JAMES FLOW: edit text → publish → visible to platform owner with name = yes; rolled back = yes
  LIMITS: one line per thing refused, with its code
  LOG: masked addresses only = yes
  SCREENS: <paths> at 1440 and 390
  AXE: 0 serious, 0 critical · LINT: 0 errors
  COMMIT: <hash(es)>
  POST-PURGE REPORT: No test data found
````

## EM6. Broadcasts

````
TASK EM6. RULES apply, plus the same FRONTEND RULES. Read spec section 6.
1. API and screens (PLATFORM_EMAIL_MANAGE):
   - write a broadcast;
   - the audience builder: roles, org units with the units below, user type, vendors (all accredited, group, chosen), chosen users;
   - always excluded: inactive users, platform accounts, no address;
   - the count and a 10-person sample (masked);
   - send now or schedule (Dubai time), throttle, confirm by typing the count;
   - progress; cancel.
   Each recipient becomes a message row with the broadcast id.
2. Playwright and API, real back end: a ZZ_E2E broadcast to ZZ_E2E users only (all .test addresses):
   - count right;
   - a ZZ_E2E platform-account user and an inactive one left out;
   - wrong typed count refused;
   - throttle at 5 per minute;
   - cancel halfway, so the rest are CANCELLED.
REQUIRED EVIDENCE:
  AUDIENCE: count <n>; platform account left out = yes; inactive left out = yes
  CONFIRM: wrong count refused = yes
  THROTTLE: <n> per minute observed
  CANCEL: sent <n>, cancelled <n>
  SCREENS: <paths> at 1440 and 390
  AXE: 0 serious, 0 critical · LINT: 0 errors
  ROUTE CHANGES: <list> (baseline updated)
  COMMIT: <hash(es)>
  POST-PURGE REPORT: No test data found
````

## EM7. The proofs

````
TASK EM7. RULES apply. Read the EM0 to EM6 reports (all PASS). One run, real back end restarted on the latest commits, ZZ_E2E data, purged at the end:
- EM-T1 to EM-T10 again;
- every email from EM0 triggered once through its real feature (to .test addresses), arriving in the fake SMTP server with the published or default wording;
- the intake tests and F-IK1 to F-IK4;
- the admin hierarchy's escalation and visibility checks (SA7 step 3), to prove nothing broke.
REQUIRED EVIDENCE:
  TESTS: EM-T1..EM-T10 <n> of 10 PASS
  REAL TRIGGERS: <n> of <n> emails arrived (template code → status)
  INTAKE: tests passed; F-IK1..F-IK4 PASS
  HIERARCHY: escalation and visibility checks PASS
  COMMIT: <hash>
  POST-PURGE REPORT: No test data found
````

## EM8. HR version: back end

````
TASK EM8. RULES apply. Read spec section 9 (it wins over E6 and earlier sections where they differ).
0. Print both branches. Run docs/sql/mail-02-hr-permissions.sql exactly as written. Grids into the report.
1. Permissions as 9.1. EMAIL_MANAGE allows:
   - every block type except raw HTML;
   - audience versions;
   - on/off for non-security emails;
   - brand and look through the form (the layout version is made from it);
   - assets, announcements and the log.
   PLATFORM_EMAIL_MANAGE alone keeps senders, routes, HTML mode, the raw HTML block, layout HTML and mail settings.
2. Registry labels (9.2): for every email, category and variable, a plain name and a one-line description (English; Arabic where shown). Every API response that HR's screens read carries them. Announcement codes are made from the title and date.
3. GET /email/map (EMAIL_MANAGE): areas, journeys, triggers in words, the order of emails, cards (name, who, status in words, languages, number of versions, security), and timing chips with their current values, owning setting and whether the caller may change them. PUT for a timing goes through the owning module's settings API and its permission.
4. Autosave: PATCH a draft at most every 2 seconds per user; returns "Saved" and the time. GET /email/versions/:id/changes: the changes between the draft and the live version as a list in words, plus the blockers and warnings of 9.4 step 6.
5. Arabic: POST "start the Arabic version" copies the English blocks with each text marked translate=true.
6. Fixes of 9.7.
7. Tests (real back end, ZZ_E2E HR user and data): the permission split (HR allowed and refused, with codes), map content, timing change through the owning setting (and refused without its permission), autosave, change list, the Arabic start, codes for announcements.
REQUIRED EVIDENCE:
  BRANCHES: oms-backend <branch>, oms-prod-dev <branch>
  SQL: mail-02-hr-permissions.sql grids
  HR ALLOWED: <list>; HR REFUSED: <list with codes>
  MAP: areas <n>, emails <n>, timing chips <n> (each with its owning setting)
  TIMING: changed through <setting> = yes; without its permission → <code>
  CHANGES: "<one sample line>"; blockers <list>; warnings <list>
  ARABIC START: blocks copied <n>, marked translate = yes
  NO ZZ_E2E IN APP TEXT: 0 (search output)
  ROUTE CHANGES: <list> (baseline updated)
  PRE-PUSH: pnpm run verify:structure passes = yes
  COMMIT: <hash(es)>
  POST-PURGE REPORT: No test data found
````

## EM9. HR version: screens

````
TASK EM9. RULES apply, plus the FRONTEND RULES of docs/VENDOR-PORTAL-PROMPTS.md. Read spec section 9 and copy the layout of the canvas "Email studio for HR" (the three screens are in docs/design/email-studio/, put there by the author as screenshots; if they're missing, follow section 9 alone and say so).
1. Emails in the main menu (EMAIL_MANAGE) opens the map. The editor, brand and look, announcements and the log are as 9.3 to 9.6. The editor is WYSIWYG, with editing in place, the chip rules, "Show with example", autosave with "Saved", undo and redo, the check before going live, the Arabic side-by-side, phone and computer, and the version timeline. Drag and keyboard reordering use @dnd-kit.
2. The platform owner's Platform › Email pages stay as they are, with the 9.7 fixes, and gain a link "Open the HR view".
3. Words exactly as 9.2; no technical word on HR's screens.
4. Playwright, real back end, as an HR ZZ_E2E user: EM-T11 to EM-T17. Screenshots of map, editor (English, Arabic, phone), the check before going live, brand and look, announcement steps, at 1440 and 390 px; axe.
REQUIRED EVIDENCE:
  TECHNICAL WORDS ON HR SCREENS: 0 (pages scanned: <list>)
  EDITOR: edit in place, chip, picture, Saved, undo, redo, check, live = yes
  REQUIRED CHIP: delete refused with "<reason>"
  ARABIC: side by side, right to left, translate marks = yes
  TIMING CHIP: change saved = yes; read-only without permission = yes
  BRAND: unreadable colour refused = yes
  ANNOUNCEMENT: count, confirm, progress, stop = yes
  SCREENS: <paths> at 1440 and 390
  AXE: 0 serious, 0 critical · LINT: 0 errors
  COMMIT: <hash(es)>
  POST-PURGE REPORT: No test data found
````

## EM10. HR version proofs

````
TASK EM10. RULES apply. Read the EM8 and EM9 reports (both PASS). (Second run, 30 Dec: the first run made a test wording live on the real data-collection link email and changed the real look; the owner undid that with mail-03-test-cleanup.sql. This time follow the rule "Never change a real email or the real look". Also fix first what the first run found: the vendor-group choice for "A different email for some people" is a dropdown of real vendor groups by name (with search), never a text field for an id; the role, unit and user-type choices likewise.) Restart both servers on the latest commits. As a new HR ZZ_E2E user who has never used the studio, do these five jobs in Chrome, start to finish, without opening any Platform page, and write down for each the number of clicks and anything that needed explaining:
(a) change the wording of the data-collection link email, check it, and stop before "Make it live"; then make a ZZ_E2E copy live;
(b) add a logo and change the button colour, see it in the previews, and stop before "Use this look for all emails"; then apply it on a ZZ_E2E layout through the same screen;
(c) give vendors in a ZZ_E2E vendor group their own version of the document-expiry email;
(d) start the Arabic version of the sign-in code email;
(e) send an announcement to ZZ_E2E vendors' users.
Then EM-T11 to EM-T17 again (EM-T17 with a real send to the ZZ_E2E users, arriving in the fake SMTP server), the earlier EM-T1 to EM-T10, the intake tests and F-IK1 to F-IK4 in Chrome.
REQUIRED EVIDENCE:
  FIRST-TIME JOBS: (a) <clicks> (b) <clicks> (c) <clicks> (d) <clicks> (e) <clicks>; needed explaining: <list or none>
  REAL EMAILS TOUCHED BY TEST USERS: 0 (query output)
  AUDIENCE PICKER: dropdown by name for vendor group, role, unit, user type = yes
  TESTS: EM-T1..EM-T17 <n> of 17 PASS
  INTAKE: tests passed; F-IK1..F-IK4 in Chrome PASS
  COMMIT: <hash>
  POST-PURGE REPORT: No test data found
````