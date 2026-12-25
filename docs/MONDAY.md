# Monday: the last four tasks (25 Dec 2026)

This one file holds everything Antigravity needs until Monday. Copy it into `docs/` of both main repos (`oms-backend`, `oms-prod-dev`) once, commit, and paste the line below into a new conversation four times. Nothing else in this file will change before Monday.

## The line (same every time)

````
Read docs/MONDAY.md. Do the first task in its order table whose report doesn't have all three: PASS on its first line, the line "Run from docs/MONDAY.md" on its second line, and every REQUIRED EVIDENCE line of that task with real values. Do that one task, following the RULES in this file, write its report with those first two lines, then stop. If all four have them, reply "Ready for Monday".
````

## Order

| # | Task | Report |
| :--- | :--- | :--- |
| 1 | FIX0: main back end boots, festival work moved out, intake fixes committed | docs/reports/FIX0-report.md |
| 2 | U6: the six-step vendor form, proven against the real API | docs/reports/U6-report.md |
| 3 | FB2: the 23 Dec changes on every screen | docs/reports/FB2-report.md |
| 4 | F4: the whole flow end to end, no mocks | docs/reports/F4-report.md |

Reports from earlier runs don't have the second line, so they never count here: that's on purpose.

## RULES

## Rules for U0 to U6

- **Read first:** `docs/INTAKE-UI-DESIGN.md` (the contract for every screen) and `docs/EMPLOYEE-INTAKE-21-DEC.md` (the rules behind them).
- **Rules in force:** FRONTEND RULES and FAST UI TESTS of `docs/VENDOR-PORTAL-PROMPTS.md`, plus the ALWAYS rules of `docs/MASTER-PROMPT-21-DEC.md`.
- **Next.js app router,** following how `oms-prod-dev` already builds pages. Reuse its shared components (PageHeader, Tabs, Table, Badge, Button, Sheet/Drawer, EmptyState, FileDropzone, Stepper, form inputs). If one is missing, add it to the shared folder once, not inside an intake page.
- **Words, not codes:** never show a raw code. Use the one mapping from U0.
- **The back end:** when a screen needs data the API doesn't give, add it in `oms-backend` (the intake module's rules, permissions checked, no schema change) and commit it separately with its test.
- **Test data and screenshots:**
  - Make test data through the real APIs, as ZZ_E2E rounds and vendors.
  - Screenshots at 1440 and 390 px go to `docs/evidence/intake/<task>/`.
  - Purge after every task, even on failure. The REPORT must then say "No test data found".
- **Real back end, no mocks (added 25 Dec):** every flow test runs against the running back end and DIEZ-BUILD-DB with ZZ_E2E data. No page.route or other API mocks, no temporary preview routes, no isolated Nest module in place of the real AppModule. A screenshot may show a state that is hard to reach (locked, sent back) only if that state was made through the real API.
- **Commit before you report:** the report names the commit; uncommitted work doesn't count.
- **Checks:** lint on changed files: 0 errors. No sideways scroll at 390 px. Axe on each new page: 0 serious, 0 critical.
- **Finishing:** "DEFERRED" only for something outside the code, with the blocker named. Never for time or size: if a task is long, keep going.
- **Folders:** only the main folders oms-backend and oms-prod-dev. Never festival work here.
- **Read for the rules behind the screens:** docs/INTAKE-UI-DESIGN.md (section 0 wins) and docs/EMPLOYEE-INTAKE-21-DEC.md (section 0b wins).

## FIX0. The main back end boots

````
TASK FIX0. Work in the main folders oms-backend and oms-prod-dev (not the -festival ones).
1. Commit the uncommitted intake fixes (U3, U4, U6: the .hrLabel fix and the contrast fixes) as "intake-ui: 25 Dec fixes".
2. Festival work (FestivalsModule, FestivalsService, festival files and any festival lines in app.module.ts) doesn't belong in these folders. Move it to oms-backend-festival and oms-prod-dev-festival on branch festival-themes (git stash push -u on just those paths here, git stash pop there), and check the main branches contain none of it.
3. Start the full back end (AppModule) and show it boots and the health endpoint answers.
Report docs/reports/FIX0-report.md, PASS or FAIL on the first line.
REQUIRED EVIDENCE:
  GIT STATUS: <short status of all four folders>
  FESTIVAL IN MAIN: files = 0
  BOOT: "<the Nest started line>"
  HEALTH: <status and body>
````

## U6. The vendor employee form

````
TASK U6. Rules for U0 to U6 apply. Build docs/INTAKE-UI-DESIGN.md section 3.5 as changed by its section 0 (six steps, onshore/offshore, required marks, Title case, age shown) at /intake/[token]/employees/new and /[submissionId].
- Start choice: Start from documents (passport and Emirates ID → form with suggestions) or Type everything.
- The six-step stepper of design section 0 with autosave per step ("Saved 10:42"), names forced to capitals, conditional fields (marriage date, university and country, relative details, visa unless UAE), the client's field set exactly as spec section 2a.
- Documents step: the client's checklist cards with notes, dropzones with preview, number and dates per the type's rules, two Emirates ID sides, photo criteria, Add another document, the Personal Information Form card (Download to sign, signed upload, signed-on date).
- OCR suggestion chips with Use / Ignore, never silent; low-confidence message.
- Check and submit: what's missing with links to the step; Submit to DIEZ; Save and finish later. Locked and sent-back states.
DONE WHEN, in the browser on a 390 px viewport, an entry is started from a generated passport and Emirates ID image, suggestions are used, every step is completed, the form PDF is downloaded and the signed copy uploaded, and the entry is submitted; and a sent-back entry shows HR's note on the right step and can be resubmitted.
REQUIRED EVIDENCE:
  REAL API: one onshore and one offshore person filled in through the form, saved, reloaded and read back through GET /intake/vendor/submissions/:id with every field the same; submitted; seen by HR in the queue
  COMMIT: <hash>
  SCREENS: start choice, each of the six steps (step 4 once onshore and once offshore), OCR chips, documents step with the PIF card, check-and-submit with missing items, locked entry, sent-back entry — 390 and 1440 paths
  FLOW: started from documents (<n> suggestions used); PDF downloaded (<bytes>); submitted; sent back and resubmitted
  AXE: 0 serious, 0 critical · LINT: 0 errors
  POST-PURGE REPORT: No test data found
````

## FB2. The 23 Dec changes on the screens already built

````
TASK FB2. Rules for U0 to U6 apply. U0 to U5 were built before the client's feedback of 23 Dec, so they still say "round" and still show import. Apply docs/INTAKE-UI-DESIGN.md section 0 to every intake screen built so far (HR: home, New batch, batch page, review queue, entry page, Imports; vendor: sign-in, home, uploads). U6's form is its own task: don't redo it here. URLs, routes and code names stay as they are.
1. Words (I18): the menu entry is "Employee data collection"; every word a person reads says "batch" instead of "round": tabs, buttons, headings, breadcrumbs, empty states, toasts, confirmations, page titles, vendor pages. Put the words in the U0 mapping, not inside pages.
2. Import switched off (I26): the back end tells the screens whether import is on (add importEnabled to an existing intake response; intake module only). While it is false, the queue's Import and bulk import and the import sheet are hidden, and the Imports tab shows "Import opens once the approval step is ready."
3. Keys (I20, I22): no staff number or employee number anywhere on the vendor side. The vendor home lists people by name and the masked passport number (•••••567). The Onshore or Offshore badge shows in the vendor list, the HR queue and the entry header. The zip instructions say <passport number>_<document type>.<ext>. The template download gives the FB1 template.
4. Required marks and the product name: required fields carry * and the line "Fields marked * are required." on the HR entry page. NEXT_PUBLIC_APP_DISPLAY_NAME is used in page titles, the login page and the vendor shell.
5. Security check on the U5 proxy change: calls to /api/intake/vendor/* without the vendor session cookie get 401 from the back end, and with an HR session but no vendor cookie also get 401.
6. Playwright: one test that walks HR home → New batch → batch page → queue → Imports and asserts no visible "round" and no Import button; one vendor test for the home list (masked passports, badges) and a zip named by passport number.
DONE WHEN those tests pass. Commit "data collection: 23 Dec words and keys on the screens". Report docs/reports/FB2-report.md, PASS or FAIL on the first line.
REQUIRED EVIDENCE:
  WORDS: visible "round" on intake pages = 0 (pages checked: <list>)
  IMPORT HIDDEN: Import buttons = 0; Imports tab says "Import opens once the approval step is ready."
  VENDOR LIST: passports shown masked = yes; staff number column = none; badges = Onshore/Offshore
  ZIP NAMES: "<passport>_PASSPORT.pdf" stored; an old staff-number name rejected with "<message>"
  TEMPLATE: headers = <list in order>
  VENDOR PROXY: no cookie → 401; HR session only → 401
  APP NAME: page title = "<value>"
  SCREENS: HR home, New batch step 1, batch page, review queue, Imports tab, entry header, vendor home — 1440 and 390 paths
  AXE: 0 serious, 0 critical · LINT: 0 errors
  POST-PURGE REPORT: No test data found
````

## F4. The whole flow, end to end

````
TASK F4 (employee intake). (Second run, 25 Dec: the first run, on 22 Dec, tested the screens and fields from before the client's 23 Dec feedback. Run every test again against the current screens: batch wording, the six-step form, one onshore and one offshore person, passport-number Excel and zip, import switched off in the app. Turn import on for the test process only, through INTAKE_IMPORT_ENABLED; never change .env.) Read docs/EMPLOYEE-INTAKE-21-DEC.md sections 0b and 6. (Third run, 25 Dec: the second run's browser tests used page.route mocks and preview routes, and the back-end tests ran in an isolated module, so the flow was never proven end to end. Run every test against the full back end (AppModule) and DIEZ-BUILD-DB, in Chrome, with no mocks and no preview routes.) Back end and front end dev servers running on the latest commits. Only the tests.
1. The remaining back-end tests IK-5 to IK-11 and IK-7a against the real database and file storage (F1 and F2 already cover import and OCR; reuse their helpers).
2. Chromium F-IK1 to F-IK4: HR creates a round and sends a link (code from the test-only route) → the vendor signs in, uploads a copy of docs/client/Outsourced_Employee_Data_Template.xls with one synthetic row, finishes the form, uses Start from documents, uploads a zip, sees the OCR warning, submits → HR sends one back, the vendor fixes it → HR completes, ticks the checks, approves, dry-runs, imports → the employee opens in Employees with its documents. Screenshots at 390 and 1440 px; axe with no serious or critical findings.
3. ZZ_E2E data, purge at the start and in teardown even on failure; REPORT "No test data found" at the end.
DONE WHEN every IK and F-IK test passes. Fix code where a test finds a real fault (commit separately). Commit "intake: proofs". Report docs/reports/F4-report.md, PASS or FAIL on the first line.
REQUIRED EVIDENCE: NO MOCKS: full AppModule, real API, page.route used = 0; COMMITS: <backend hash> <frontend hash>; FIELD SET: 23 Dec (one onshore and one offshore person submitted); IMPORT SWITCH: off in the app, on for the test process only; then one line per test ID with PASS and its duration: IK-1, IK-2, IK-3, IK-4, IK-4a, IK-5, IK-6, IK-7, IK-7a, IK-8, IK-9, IK-10, IK-11, F-IK1, F-IK2, F-IK3, F-IK4; the screenshot paths; axe: 0 serious, 0 critical; POST-PURGE REPORT: No test data found.
````
