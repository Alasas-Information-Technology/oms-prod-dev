# Employee intake: build runbook (22 Dec 2026)

**Builds everything first, then proves it.** It replaces the order in `INTAKE-FINISH-PROMPTS.md`; the task texts for F1, F2, F4 and F5 stay there and this runbook points to them. The screens follow `INTAKE-UI-DESIGN.md`.

**The order (updated 23 Dec for the client's feedback and Monday's go-live):** the vendor side comes before the HR review screens, because vendors start on Monday 28 Dec and HR reviews later in the week.

| # | Task | What | Needed by |
| :--- | :--- | :--- | :--- |
| 1 | F1 | Import into employees: clean-up, fixes, real import (`INTAKE-FINISH-PROMPTS.md`) | — (import stays off until Phase 2) |
| 2 | F2 | Zip, OCR, Start from documents, back end (`INTAKE-FINISH-PROMPTS.md`) | Monday |
| 3 | FB1 | The client's feedback of 23 Dec, back end (below) | Monday |
| 4 | U0 | The API the screens need, and the shared words-and-colours mapping | Monday |
| 5 | U1 | HR: module home, batch cards, New batch | Monday |
| 6 | U2 | HR: batch page, add vendors, send links | Monday |
| 7 | U5 | Vendor: shell, sign-in, home, Excel and zip upload | Monday |
| 8 | U6 | Vendor: the employee form (six steps), documents, OCR | Monday |
| 9 | U3 | HR: review queue (import hidden while switched off), Imports tab | Wed 30 Dec |
| 10 | U4 | HR: entry page | Wed 30 Dec |
| 11 | F4 | All intake tests, including the browser flow | Wed 30 Dec |
| 12 | F5 | The full back-end suite, then the IA9a and VMX proofs | Before UAT |

**What the screens follow:** U0 to U6 follow `INTAKE-UI-DESIGN.md`, including its section 0 (the 23 Dec changes). The rules are in `EMPLOYEE-INTAKE-21-DEC.md` section 0b (I18 to I28).

## Before the first paste (you)

1. **Files:** put `INTAKE-BUILD-RUNBOOK.md`, `INTAKE-UI-DESIGN.md`, `EMPLOYEE-INTAKE-21-DEC.md` and the latest `INTAKE-FINISH-PROMPTS.md` into `docs/` in both repos. Put `qa-04-e2e-purge-v4.sql`, `intake-02-fixes.sql` and `intake-03-feedback.sql` into `oms-backend/docs/sql/`. Commit.
2. **Servers:** both dev servers must be startable. Antigravity restarts them when a task needs it.

## The one line to paste (a new Antigravity conversation each time)

````
Read docs/INTAKE-BUILD-RUNBOOK.md. Take the first task in its order table whose report (docs/reports/<task>-report.md) is missing, doesn't say PASS on its first line, or doesn't contain every line of that task's REQUIRED EVIDENCE with real values from a real run. Run that one task exactly as written (for F1, F2, F4 and F5 the text is in docs/INTAKE-FINISH-PROMPTS.md; for FB1 and U0 to U6 it is below in this runbook), then put PASS or FAIL as the report's first line and add a line to docs/reports/INTAKE-PROGRESS.md (task, PASS or FAIL, commit, date). If every task already passes, reply "Intake built and proven" and do nothing else. Then stop.
````

Paste it again, each time in a new conversation, until it replies "Intake built and proven". Send me any report that says FAIL twice.

---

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
- **Checks:** lint on changed files: 0 errors. No sideways scroll at 390 px. Axe on each new page: 0 serious, 0 critical.
- **Finishing:** "DEFERRED" only for something outside the code, with the blocker named. Never for time or size: if a task is long, keep going.

## FB1. The client's feedback of 23 Dec, back end

````
TASK FB1. Read docs/EMPLOYEE-INTAKE-21-DEC.md section 0b (I18 to I28) and docs/INTAKE-UI-DESIGN.md section 0. BACKEND RULES and FAST TESTS of docs/REQUISITION-FLOW-REVISION-4-PROMPTS.md and the ALWAYS rules of docs/MASTER-PROMPT-21-DEC.md apply. Print DB_NAME() first.
0. Run oms-backend/docs/sql/intake-03-feedback.sql exactly as written (the author's file; no other schema change). Grids into the report.
1. Field set (I19): validation, the vendor submission API and the HR view follow section 0b's field list: the dropped fields are no longer required or returned to the vendor; religion Other requires religion_other; education_completion_date required (not in the future, not before the date of birth + 15 years); emergency contact relation from the list; location_type required.
2. Onshore and offshore (I21): the checklist rules IF_ONSHORE, IF_OFFSHORE and IF_ONSHORE_NOT_UAE drive the required documents; the national ID number is encrypted with a keyed hash like the Emirates ID and used in the duplicate checks; offshore entries need no visa and no labour card.
3. Keys (I20, I22): vendor_staff_no and the Employee Id column are gone from the vendor API, the Excel template and the upload; Excel rows and zip files match on the passport number (update the entry with the same passport number in this vendor's batch; zip names <passport number>_<type>.<ext>); the template is James's columns in his order without Employee Id, then the added columns of design section 0, required headers marked, the instructions sheet with the legend and lists; the client's own .xls still uploads (its Employee Id column ignored with a note).
4. Names and age (I23, I24): names stored in Title case (handling Mc/Mac, hyphens and apostrophes sensibly: "Al-Mansoori", "O'Brien"); age never stored, worked out in responses; the sheet's Age column only produces a warning when it differs.
5. Words (I18): every text the back end produces (emails, the vendor link email, PDFs, Excel sheet names and headers, error messages) says "Employee data collection" and "batch".
6. Switches: INTAKE_IMPORT_ENABLED (default false) makes POST /intake/import answer 409 INTAKE_IMPORT_OFF with a message in words; APP_DISPLAY_NAME used in emails, PDFs and the vendor pages (also add NEXT_PUBLIC_APP_DISPLAY_NAME in oms-prod-dev and use it in the app title, login and vendor shell). Both in .env.example.
7. Tests against the real database: an onshore entry needs the Emirates ID and visa, an offshore one the national ID and no visa; Other religion needs its text; a second Excel upload with the same passport number updates, not duplicates; the client's .xls uploads with Employee Id ignored; names come back in Title case; import answers 409 while switched off. Purge at the end.
DONE WHEN those tests pass. Commit "data collection: client feedback 23 Dec". Report docs/reports/FB1-report.md, PASS or FAIL on the first line.
REQUIRED EVIDENCE:
  SQL: intake-03-feedback.sql grids (the checklist with the new rules and NATIONAL_ID)
  ONSHORE: required documents = <list>
  OFFSHORE: required documents = <list> (no visa, no labour card)
  EXCEL: second upload with the same passport number: updated=1 created=0
  CLIENT XLS: uploaded, Employee Id ignored (note shown)
  NAMES: "tARIQ al-mansoori" came back as "<result>"
  IMPORT SWITCH: POST /intake/import → 409 INTAKE_IMPORT_OFF
  POST-PURGE REPORT: No test data found
````

## U0. The API the screens need, and the shared mapping

````
TASK U0. Rules for U0 to U6 in docs/INTAKE-BUILD-RUNBOOK.md apply.
1. oms-backend: everything in docs/INTAKE-UI-DESIGN.md section 6 that the intake API doesn't have yet (round summaries with per-vendor counts, link state and last opened; queue counts per status chip; vendor home summary with per-entry completeness and what's missing; import batch detail; round create with name, closing date, message, retention and vendorIds; add and remove vendors; delete an empty round; the vendor picker list). Tests against the real database.
2. oms-prod-dev: one module lib/intake/labels.ts (or the repo's equivalent place) with design section 7's mapping (code → HR word, vendor word, badge tone) and an IntakeStatusBadge component built on the shared Badge; the Emirates ID mask format of design principle 1; a date helper giving "29 Dec 2026" and "in 7 days"/"2 days ago" in Dubai time.
DONE WHEN the new routes answer with real data and their tests pass, and the label module has unit tests for every code.
REQUIRED EVIDENCE:
  ROUTES: one line per new or changed route with method, path and HTTP status from a live call
  TESTS: back end <n> passed; labels <n> passed
  POST-PURGE REPORT: No test data found
````

## U1. Module home, Rounds tab, New round

````
TASK U1. Rules for U0 to U6 apply. Build docs/INTAKE-UI-DESIGN.md sections 2 (top), 2.1 and 2.2, replacing what exists at /app/workforce/intake (the name-only form goes).
- Module home with tabs Rounds · Review queue (count) · Imports, PageHeader with New round, the "How intake works" strip when there are no rounds.
- Round cards with status badge, closing date in words, vendors invited and opened, the entry progress bar by status, Open round, More menu (Edit, Close, Export Excel, Delete only when empty); filter chips.
- /app/workforce/intake/rounds/new: the three-step page (details with the default message, vendor picker with the no-email rule and the "Create it in Vendors" link, check and create with Create and send links / Save as draft), landing on the round page.
DONE WHEN a round can be made from start to finish in the browser with vendors and a closing date, and the list shows it as a card with progress.
REQUIRED EVIDENCE:
  SCREENS: home empty, home with rounds, new round step 1, step 2 (with a vendor that has no email shown disabled), step 3 — each with 1440 and 390 paths
  FLOW: round "<name>" created with <n> vendors, closing <date>, landed on its round page
  AXE: 0 serious, 0 critical · LINT: 0 errors
  POST-PURGE REPORT: No test data found
````

## U2. Round page

````
TASK U2. Rules for U0 to U6 apply. Build docs/INTAKE-UI-DESIGN.md section 2.3 at /app/workforce/intake/rounds/[roundId], replacing the current page.
- Header by state (Draft: Open round; Open: Send links to all not sent; More: Close, Export, Edit), message to vendors with Edit, the six summary tiles each opening the queue filtered.
- Vendors table: masked contact, link state badge with time, entries with mini status bar, Send link / Send again (with the warning), ⋯ menu (Revoke, View entries, Remove when empty).
- Add vendors in a side sheet with the U1 picker.
- The link panel after sending: "Link sent to …", Copy link once, the "won't be shown again" line.
- Closed banner.
DONE WHEN, in the browser, vendors are added to a round, links are sent and copied, one is revoked, and the tiles lead to the filtered queue.
REQUIRED EVIDENCE:
  SCREENS: draft round, open round with vendors, add-vendors sheet, link panel, closed round — 1440 and 390 paths
  FLOW: vendor added; link sent (masked address shown); copy worked; revoked; tile "To review" opened the queue with the round filter
  AXE: 0 serious, 0 critical · LINT: 0 errors
  POST-PURGE REPORT: No test data found
````

## U3. Review queue, import flow, Imports

````
TASK U3. Rules for U0 to U6 apply. Build docs/INTAKE-UI-DESIGN.md sections 2.4, 2.6 and 2.7.
- Queue: status chips with counts (default Needs review), Round / Vendor / Match filters, Has warnings, search, columns as the design, row → entry page with filters kept in the URL, checkboxes and the bulk bar (Approve with the skipped-and-why summary, Send back with one note, Import… for approved only).
- Import flow sheet: checking with progress, per-person results in words with Open entry for the ones that can't be imported, "Import <n> employees", results with Open employee links.
- Imports tab: batches with by, round and counts, dry runs hidden behind "Show checks too"; /app/workforce/intake/imports/[batchId] with per-person rows and links.
DONE WHEN, in the browser, a mixed set of entries is filtered, bulk-approved (one skipped with its reason), and imported through the sheet, and the batch page shows each person with a working link to the new employee.
REQUIRED EVIDENCE:
  SCREENS: queue default, queue filtered, bulk bar, import sheet (checking, results, done), imports list, batch page — 1440 and 390 paths
  FLOW: <n> approved, <n> skipped (reason); import created <n>, linked <n>, failed <n>; employee link opened EMP <code>
  AXE: 0 serious, 0 critical · LINT: 0 errors
  POST-PURGE REPORT: No test data found
````

## U4. Entry page

````
TASK U4. Rules for U0 to U6 apply. Build docs/INTAKE-UI-DESIGN.md section 2.5 at /app/workforce/intake/submissions/[submissionId], replacing the current page.
- Header with status, vendor, staff no., previous and next in the current queue order; the match banner with Open employee and Link to this employee instead.
- Left: collapsible sections with values and per-field warnings (OCR differences included), inline Edit per section, documents as cards by checklist item opening a preview drawer (image zoom, PDF viewer, number and dates), history timeline.
- Right, sticky (under the data with a bottom decision bar at 390 px): HR completion with suggestion chips and Use, autosave with Saved indicator; Checks (photo criteria with the photo; attested original per certificate); Decision with Approve disabled and the missing list under it, Send back and Reject panels with notes.
DONE WHEN, in the browser, an entry is opened from the queue, a vendor field corrected, the HR fields completed using a suggestion, both checks ticked, approved, and Next moves to the following entry.
REQUIRED EVIDENCE:
  SCREENS: entry with warnings and match banner, document drawer (image and PDF), HR panel before and after completing, approve disabled with its missing list, send back panel, 390 layout with the bottom bar — 1440 and 390 paths
  FLOW: correction saved (history line shown); suggestion used; checks ticked; approved; next entry opened
  AXE: 0 serious, 0 critical · LINT: 0 errors
  POST-PURGE REPORT: No test data found
````

## U5. Vendor: shell, sign-in, home, uploads

````
TASK U5. Rules for U0 to U6 apply. Build docs/INTAKE-UI-DESIGN.md sections 3 (shell), 3.1, 3.2, 3.3 and 3.4, replacing the current /intake/[token] page. No OMS shell; mobile-first; large touch targets.
- Shell with DIEZ logo, round, vendor, closing date in words, Help (DIEZ contact), Sign out.
- Sign in: masked email, Send code, 6-box code input with paste support, resend timer, locked and invalid-link messages.
- Home: HR's message, the counts line, the three big actions, the downloads, the list with vendor-side status words and completeness and HR notes with Fix / Finish, Submit <n> ready with the after-submit message.
- Excel upload page with per-row results and Finish details; zip upload page with the naming help, per-file results and OCR warnings.
DONE WHEN, in the browser on a 390 px viewport, a vendor signs in with the code (read through the test-only route), uploads a copy of docs/client/Outsourced_Employee_Data_Template.xls with two synthetic rows and a zip, sees the results, and submits a ready entry.
REQUIRED EVIDENCE:
  SCREENS: sign in, code entry, locked, invalid link, home empty, home with entries, Excel results, zip results — 390 and 1440 paths
  FLOW: signed in; Excel: <n> added, <n> skipped (Xxxx row); zip: <n> saved, <n> not saved; submitted <n>
  AXE: 0 serious, 0 critical · LINT: 0 errors
  POST-PURGE REPORT: No test data found
````

## U6. Vendor: the employee form

````
TASK U6. Rules for U0 to U6 apply. Build docs/INTAKE-UI-DESIGN.md section 3.5 as changed by its section 0 (six steps, onshore/offshore, required marks, Title case, age shown) at /intake/[token]/employees/new and /[submissionId].
- Start choice: Start from documents (passport and Emirates ID → form with suggestions) or Type everything.
- The six-step stepper of design section 0 with autosave per step ("Saved 10:42"), names forced to capitals, conditional fields (marriage date, university and country, relative details, visa unless UAE), the client's field set exactly as spec section 2a.
- Documents step: the client's checklist cards with notes, dropzones with preview, number and dates per the type's rules, two Emirates ID sides, photo criteria, Add another document, the Personal Information Form card (Download to sign, signed upload, signed-on date).
- OCR suggestion chips with Use / Ignore, never silent; low-confidence message.
- Check and submit: what's missing with links to the step; Submit to DIEZ; Save and finish later. Locked and sent-back states.
DONE WHEN, in the browser on a 390 px viewport, an entry is started from a generated passport and Emirates ID image, suggestions are used, every step is completed, the form PDF is downloaded and the signed copy uploaded, and the entry is submitted; and a sent-back entry shows HR's note on the right step and can be resubmitted.
REQUIRED EVIDENCE:
  SCREENS: start choice, each of the six steps (step 4 once onshore and once offshore), OCR chips, documents step with the PIF card, check-and-submit with missing items, locked entry, sent-back entry — 390 and 1440 paths
  FLOW: started from documents (<n> suggestions used); PDF downloaded (<bytes>); submitted; sent back and resubmitted
  AXE: 0 serious, 0 critical · LINT: 0 errors
  POST-PURGE REPORT: No test data found
````