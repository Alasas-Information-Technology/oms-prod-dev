# Finishing employee intake: five short prompts (21 Dec 2026)

**Why five, not one.** Runs C, D and E each stopped after the first big chunk. They marked the rest PARTIAL, DEFERRED or NOT RUN, even when told not to. One long prompt in one Antigravity conversation runs out of room. Five short ones, **each pasted into a new Antigravity conversation**, each small enough to finish, do the same work without the stopping.

**Already done** (runs D and E): tables, checklist, permissions, I17 (work email optional for outsourced), HR routes (rounds, links, submissions, corrections, file streaming, attested-original check, suggestions), the HR round page and entry page, the management tabs, and the vendor code page.

**Before F1:** restart the back end on the latest commit (`654afc2` or later). Run E built routes the server hasn't loaded yet.

## The runbook: one line, pasted again until it's done

You don't need to copy the five prompts by hand. Paste this **same line** into a **new** Antigravity conversation. It picks the next unfinished task, does it, and stops. Then open a new conversation and paste the same line again. After five pastes (more if a task needs a second go) everything is done.

````
Read docs/INTAKE-FINISH-PROMPTS.md. Find the first of F1 to F5 whose report (docs/reports/F1-report.md … F5-report.md) is missing, doesn't say PASS on its first line, or doesn't contain every line of that task's REQUIRED EVIDENCE with real values from a real run. Run that one task exactly as written there, then put PASS or FAIL as the report's first line, and update docs/reports/INTAKE-PROGRESS.md (one line per task: ID, PASS or FAIL, commit, date). If all five already say PASS, reply "Intake finished" and do nothing else. Then stop.
````

**Why a new conversation each time:** a fresh conversation has its full room for one task. That room is what ran out in runs C, D and E.

**REQUIRED EVIDENCE (added 22 Dec):** each task now lists the exact lines its report must contain, copied from a real run. A report without them doesn't count, whatever its first line says. That's because the first F1 report said PASS, but its own output showed the import never created an employee: the dry run failed on missing HR fields and nothing went further. The line above checks the evidence, so the next paste redoes F1.

**Your part:** paste the line (the updated one above) and wait for it to stop. Repeat until `INTAKE-PROGRESS.md` shows five PASS lines, or it replies "Intake finished". If the same task comes back FAIL twice, send me its report and I'll split it.

The five tasks are below, for reference. The line above runs them.

---

## F1. Import: create the employee (the core)

````
TASK F1 (employee intake). Read docs/EMPLOYEE-INTAKE-21-DEC.md sections 2b and R6, and docs/reports/MASTER-RUN-21-DEC-E.md. BACKEND RULES and FAST TESTS of docs/REQUISITION-FLOW-REVISION-4-PROMPTS.md and the ALWAYS rules of docs/MASTER-PROMPT-21-DEC.md apply. Print DB_NAME() first (DIEZ-BUILD-DB). The only schema change allowed: step 0's two author-written SQL files, run exactly as written. This task is only the import; do nothing else.
0c. (Fourth attempt, 25 Dec, after the third attempt's report.) Keep commit abe170c's fixes (they are right). The third attempt ran an older copy of this task, so do step 0b now, and fix two things it found:
   - Only 5 of the checklist's document types were active, so the other checklist documents were never imported, and nothing said so. Find which employee_type_code values in intake.tbl_Required_Document have no active, undeleted row in masters.tbl_Employee_Document_Type, and report them. Don't change those rows (they are the author's data: tell the author in the report). Change the import so that it never drops a document silently: the dry run lists, for each entry, every document it can't import and why, in words, and the entry is not imported until that is sorted.
   - The fallback document number `${doc_type_code}-${empCode}` writes a made-up number into the employee record. Remove it. If a type needs a number and the entry has none, the dry run says so in words ("Police clearance: the certificate number is missing") and HR types it on the entry page. A type that needs no number gets none.
0b. (Third attempt, 25 Dec.) The second attempt passed the import but did not do step 0a, its report lacks the IMPORT ROW, ACTOR and DOCUMENT PATH lines, and its LINK test linked a test entry to REAL employee 1101994. Steps 0 and 0's SQL are already done: don't run those files again. Do this instead, in this order:
   - Check employee 1101994 was not changed by that test: list every row the import or link path could have written for that employee (employee files and their versions and events, employee version history, audit rows, emergency contacts, family, qualifications, photo, outsourced and vendor fields) with a date of 22 Dec 2026 or later. If any came from the test, tell the author in the report with the table, key and column (no personal values), and change nothing by hand.
   - Do step 0a in full (nothing in it is optional).
   - FB1 has since changed the field set (EMPLOYEE-INTAKE-21-DEC.md section 0b, I19): father and mother, place of birth and relative in DIEZ are gone; onshore/offshore, one emergency contact with its relation, and the education completion date are in. The test entry and the section 2b mapping follow the new set. Where step 1 below names a dropped field, skip it.
   - Import is switched off (INTAKE_IMPORT_ENABLED=false). The test sets INTAKE_IMPORT_ENABLED=true for its own process only; never change .env.
0. (Second attempt, 22 Dec.) The first attempt imported correctly but its teardown was refused, so its test data is still in the database. Run oms-backend/docs/sql/qa-04-e2e-purge-v4.sql (GO batches; it replaces the purge and ends with a REPORT) and oms-backend/docs/sql/intake-02-fixes.sql. Then purge DELETE through the endpoint, and REPORT must say "No test data found" before you go on. Put the grids in the report.
0a. Fix what the first attempt worked around, in commit "intake: import fixes":
   - store WOULD_CREATE and WOULD_LINK in intake.tbl_Import_Row as they are (intake-02 widened the column); remove the SKIPPED mapping;
   - the import runs as the HR user who pressed Import, with that user's real permissions: refuse with 403 if they don't hold EMPLOYEE_CREATE as well as INTAKE_IMPORT; never a made-up permission set such as ['*']; created_by and the version history name that user;
   - import IntakeModule's dependency on the employees module properly (module imports), not ModuleRef with strict: false;
   - documents and their files go through the employee documents service (the same path the employee Documents tab uses: slots, versions, events, history), not a direct insert into employee.tbl_Employee_File; if that service can't take a file already in storage, add that ability to it, inside the employees module;
   - the LINK test links to a ZZ_E2E employee (for example the one this test just created, through a second entry), never to a real employee.
1. In runImport (src/modules/intake): dry run inside a rolled-back transaction; import one transaction per person through the existing employee-create service and the employee documents commit path, with every field as spec section 2b (identity, personal, contact, both emergency contacts, father and mother as family, the qualification with its attested certificate, relative in DIEZ in More details, work phone as office extension, placement and work setup from the HR fields, outsourced and vendor, I17 work email); documents copied through file storage from DIEZ/employee-intake/... into the employee's folder, accepted by the approving HR user; the photo as profile photo; imported_employee_id and imported_employee_file_id set; LINK for an existing employee; never twice; a failure stays APPROVED with its reason in words.
2. GET /test-support/e2e/intake-code/:roundVendorId under the IB4 guards, ZZ_E2E rounds only.
3. One integration test against the real database and file storage: a ZZ_E2E round and vendor, one entry with every checklist document, HR fields filled, approved, dry run (nothing written), import; then the employee reads back through the employee APIs with every document, the photo, both emergency contacts, father and mother and the qualification; LINK case; second import refused; purge at the end even on failure, then REPORT "No test data found".
The test entry must be complete: every R field of spec 2a, every checklist document (two Emirates ID sides), and every HR field filled from real masters rows (org unit, designation, reporting manager, location, shift, arrangement, overtime, attendance) with an employee number starting ZZ_E2E_ so the purge removes the employee too. A dry run that fails is not the end of the test: fix the data or the code and carry on to the real import.
DONE WHEN the test passes and the report contains the REQUIRED EVIDENCE. Commit "intake: import into employees". Report docs/reports/F1-report.md: PASS or FAIL on the first line, then per step, the evidence, files changed. Don't write DEFERRED; if something outside the code blocks you, name it.
REQUIRED EVIDENCE (lines printed by the live run against DIEZ-BUILD-DB, copied into the report):
  DRY RUN: WOULD_CREATE
  IMPORT: CREATED <employeeId>
  READBACK: documents=<count, at least 7> photo=yes emergencyContacts=1 qualifications=1 locationType=<ONSHORE|OFFSHORE> outsourced=yes vendor=<vendor code>
  STORAGE: employee files under DIEZ/<employee container>/... = <count>
  LINK: LINKED <employeeId> (a ZZ_E2E employee made by this test, never a real one)
  REAL EMPLOYEE 1101994: rows written by the 22 Dec test = <count, expected 0>
  DOCUMENT TYPES: checklist types with no active employee document type = <list, or none>
  NOTHING DROPPED: a document the import can't take shows in the dry run as "<message>" and the entry is not imported
  NO MADE-UP NUMBERS: documents imported with a number the entry didn't have = 0
  SECOND IMPORT: refused (<reason>)
  IMPORT ROW: WOULD_CREATE stored as WOULD_CREATE
  ACTOR: created_by = <HR user id of the test's HR persona>; an importer without EMPLOYEE_CREATE gets 403
  DOCUMENT PATH: <name of the employee documents service method used>; version history rows for the documents = <count>
  POST-PURGE REPORT: No test data found
````

## F2. Documents zip, OCR, Start from documents

````
TASK F2 (employee intake). Read docs/EMPLOYEE-INTAKE-21-DEC.md R4 and R4a and I10 to I12. Same rules as F1 (docs/INTAKE-FINISH-PROMPTS.md). Only this task.
1. POST /intake/vendor/documents-zip: names <staff number>_<type code>[_<n>].<pdf|jpg|png>; unmatched files listed, not stored; same checks and encryption as single uploads.
2. OCR on upload of a passport, Emirates ID or visa through the existing extractors by extractor_code: suggestions returned once in the response and never stored; extract_status, extract_confidence and extract_fields (names only) stored; confidence below 0.80 → "Couldn't read this clearly: type it in".
3. POST /intake/vendor/start-from-documents: passport and Emirates ID → a draft with both files attached and the suggestions returned.
4. Zip uploads: background read and compare with the entry, differences into ocr_mismatch_json (field names and document only), shown as warnings.
5. Tests against the real database: zip with good and bad names; a generated passport image with a valid MRZ gives the right suggestions; nothing but field names and confidence stored (scan the row); a date-of-birth difference gives a warning; a blank image blocks nothing. Purge at the end.
DONE WHEN those tests pass and the report contains the REQUIRED EVIDENCE. Commit "intake: zip and OCR". Report docs/reports/F2-report.md, PASS or FAIL on the first line.
REQUIRED EVIDENCE (from the live run):
  ZIP: stored=<n> rejected=<n> (rejected names listed)
  OCR PASSPORT: suggested=<field names> confidence=<value>
  START FROM DOCUMENTS: draft=<submissionId> suggested=<field names>
  STORED VALUES SCAN: no suggested value found in any intake column
  MISMATCH WARNING: date of birth (passport)
  BLANK IMAGE: "Couldn't read this clearly" and the upload saved
  POST-PURGE REPORT: No test data found
````

## F3. Vendor pages

````
TASK F3 (employee intake, oms-prod-dev). Read docs/EMPLOYEE-INTAKE-21-DEC.md sections 2a and 4 and prompt B of docs/EMPLOYEE-INTAKE-PROMPTS.md (vendor part). FRONTEND RULES and FAST UI TESTS of docs/VENDOR-PORTAL-PROMPTS.md apply. Only the vendor pages; the HR pages are done.
1. /intake/[token]/employees: list with statuses and HR notes; Add employee; Download template; Upload Excel with per-row results in words; Upload documents zip with per-file results; Submit ready entries; Sign out.
2. /intake/[token]/employees/new and /[submissionId]: the form in sections as spec 2a (General information, Relative in DIEZ, Emergency contacts UAE and home country, Work at DIEZ, IDs, Documents); names in capitals; conditional fields; locked when not editable; the checklist with client notes and photo criteria, upload per item with number and dates, two sides for the Emirates ID; Start from documents; OCR suggestions with Accept or Change, never filled in silently; Download the form to sign, the signed upload and its tick.
3. States: empty, loading at final height, every error code of spec section 5 in words, locked link, round closed, offline. 390 px first.
DONE WHEN every page works against the running back end (screenshots at 390 and 1440 px of each page) and scoped lint passes. Commit "intake-ui: vendor pages". Report docs/reports/F3-report.md, PASS or FAIL on the first line.
REQUIRED EVIDENCE:
  PAGES: list, new, edit (draft), edit (sent back, with HR note), edit (locked) — each with its 390 and 1440 screenshot paths
  FLOWS DONE BY HAND: Excel upload (per-row results shown), zip upload (per-file results shown), Start from documents (suggestions accepted), form PDF downloaded, submit
  LINT: 0 errors on changed files
  POST-PURGE REPORT: No test data found
````

## F4. The intake proofs

````
TASK F4 (employee intake). (Second run, 25 Dec: the first run, on 22 Dec, tested the screens and fields from before the client's 23 Dec feedback. Run every test again against the current screens: batch wording, the six-step form, one onshore and one offshore person, passport-number Excel and zip, import switched off in the app. Turn import on for the test process only, through INTAKE_IMPORT_ENABLED; never change .env.) Read docs/EMPLOYEE-INTAKE-21-DEC.md sections 0b and 6. Back end and front end dev servers running on the latest commits. Only the tests.
1. The remaining back-end tests IK-5 to IK-11 and IK-7a against the real database and file storage (F1 and F2 already cover import and OCR; reuse their helpers).
2. Chromium F-IK1 to F-IK4: HR creates a round and sends a link (code from the test-only route) → the vendor signs in, uploads a copy of docs/client/Outsourced_Employee_Data_Template.xls with one synthetic row, finishes the form, uses Start from documents, uploads a zip, sees the OCR warning, submits → HR sends one back, the vendor fixes it → HR completes, ticks the checks, approves, dry-runs, imports → the employee opens in Employees with its documents. Screenshots at 390 and 1440 px; axe with no serious or critical findings.
3. ZZ_E2E data, purge at the start and in teardown even on failure; REPORT "No test data found" at the end.
DONE WHEN every IK and F-IK test passes. Fix code where a test finds a real fault (commit separately). Commit "intake: proofs". Report docs/reports/F4-report.md, PASS or FAIL on the first line.
REQUIRED EVIDENCE: FIELD SET: 23 Dec (one onshore and one offshore person submitted); IMPORT SWITCH: off in the app, on for the test process only; then one line per test ID with PASS and its duration: IK-1, IK-2, IK-3, IK-4, IK-4a, IK-5, IK-6, IK-7, IK-7a, IK-8, IK-9, IK-10, IK-11, F-IK1, F-IK2, F-IK3, F-IK4; the screenshot paths; axe: 0 serious, 0 critical; POST-PURGE REPORT: No test data found.
````

## F5. The suite and the two proofs deferred three times

````
TASK F5. (Second attempt, 25 Dec. The first stopped at suite 151 of 232 when Node ran out of memory, and every browser proof failed because Chromium wasn't installed. Nothing was proven.)
0. Set things up: run npx playwright install chromium in the folder the proofs run from; run the suite with NODE_OPTIONS=--max-old-space-size=4096 (in the command, not in .env). VMX step 2 needs E2E_MAIL_SINK_PATH: if it isn't set, write that one step as blocked by it and run everything else.
Only these two things.
1. Run the whole back-end test suite once against DIEZ-BUILD-DB (pnpm test, all suites). Record suites and tests passed and failed. For each failing suite, give its first error in one line and a cause: A = the test is out of date (data, setup or a contract that has changed on purpose), B = environment, C = a real bug in the app. Fix A and B and run those suites again. Fix C only where the fix is inside one module and obvious, each in its own commit; list the rest for the author. Then purge REPORT: it must say "No test data found"; if not, name the tests that left data, fix them, run them again.
2. IA9a steps 2 and 3 and the VMX rerun (docs/RUNBOOK-MASTER.md section 4.2) in Chromium with the purge-backed personas, teardown purge even on failure.
DONE WHEN all 232 suites have run, every failure has a triage line, and the browser proofs have run in a real browser. Report docs/reports/F5-report.md: PASS on the first line only then (failing tests are recorded, not hidden).
REQUIRED EVIDENCE:
  SUITE: suites=232 of 232 completed tests=<n> passed=<n> failed=<n>
  TRIAGE: one line per failing suite: <path> | <first error> | A, B or C | fixed or listed
  EMPLOYEE DOCUMENTS AND PHOTO SUITES: PASS after abe170c (the import now uses DocumentCommitService)
  PURGE AFTER SUITE: No test data found
  IA9a (in a real browser; a browser that didn't start counts as not run): one line per persona (section head, department head, interview panel member, HR, procurement, finance, administrator, outsourced employee, vendor coordinator) with menu count, Home view, and PASS or FAIL
  VMX: one line per step 1 to 7 with PASS or FAIL
  POST-PURGE REPORT: No test data found
````