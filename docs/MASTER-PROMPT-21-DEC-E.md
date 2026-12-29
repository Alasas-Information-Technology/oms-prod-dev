# Master prompt E, 21 Dec 2026: finish employee intake for real

**Where run D left intake:** the tables, permissions and checklist are in place, and the module compiles. But most of what the spec asks for was set aside "to keep turnaround bounded":

- **The import doesn't create employees yet.** The bridge to employee create was deferred.
- **No OCR, no zip upload, no "Start from documents".**
- **Vendors can't edit or delete an entry or a file,** and HR can't correct vendor fields or open a document.
- **No retention job, and no test-only code route.**
- **Only 4 unit tests,** and none against the real database (IK-5 to IK-11 deferred).
- **Screens:** only the management page with a "New round" form, and the vendor code page. There's no round page, review queue, entry page, import dialog, vendor employee list, form, upload or documents.

The full back-end test suite and the IA9a and VMX proofs were deferred for the second time.

**What this prompt changes:** every item now has a done-when line, and "DEFERRED" is allowed only for something outside the code (a server that's down, a missing credential). It is never allowed because of time or size. If the work is long, the agent keeps going.

**New decision I17:** work email is optional for outsourced employees, and unique when given. It's in the spec, and this prompt builds it.

## Before you paste (you)

1. **Docs:** put the updated `EMPLOYEE-INTAKE-21-DEC.md` (with I17) and `MASTER-PROMPT-21-DEC-E.md` into `docs/` in both repos, and commit.
2. **Servers and tests:** keep the back end and front end dev servers runnable, and make sure nothing else is running tests.

## The prompt (paste into Antigravity)

````
MASTER RUN E, 21 Dec 2026: finish employee intake. Read fully first: docs/MASTER-PROMPT-21-DEC-E.md, docs/EMPLOYEE-INTAKE-21-DEC.md (all of it, including I17 and sections 2a and 2b), docs/EMPLOYEE-INTAKE-PROMPTS.md, docs/reports/MASTER-RUN-21-DEC-D.md, docs/reports/INTAKE-BACKEND-report.md, docs/reports/INTAKE-UI-report.md. The ALWAYS rules of docs/MASTER-PROMPT-21-DEC.md apply. No schema changes in this run: the intake tables are complete.

RULE FOR THIS RUN: "DEFERRED" is allowed only when something outside the code blocks a step (a server down, a credential missing), with that blocker named. Never for time, size or "follow-up". If a part is long, keep going until its DONE WHEN list holds. Don't stop to ask me. One commit per part; the report is written at the end.

PART 1: WORK EMAIL FOR OUTSOURCED (spec I17). In oms-backend: employee create and edit accept no work email when the employee is outsourced (assignment is_outsourced), still unique when given; internal employees unchanged; error messages unchanged otherwise. In oms-prod-dev: the employee create and edit pages show work email as optional when Outsourced is on. Tests for both cases.
DONE WHEN: an outsourced employee is created with no work email through the real API; an internal one without is refused with WORK_EMAIL_REQUIRED; a duplicate is refused with WORK_EMAIL_TAKEN.

PART 2: INTAKE BACK END, COMPLETE. Everything in spec sections 3 and 5 that INTAKE-BACKEND-report.md doesn't list, including:
 - vendor: GET, PUT (rowVersion) and DELETE (drafts only) /intake/vendor/submissions/:id; DELETE .../files/:fileId; POST /intake/vendor/documents-zip; POST /intake/vendor/start-from-documents; files typed by the checklist (requirement_code) and the registry, with number, dates, issuing country, sides;
 - OCR (R4a): the existing extractors by extractor_code, suggestions returned once and never stored, extract_status, confidence and field names stored, zip comparisons into ocr_mismatch_json (field names only);
 - submit checks: section 2a's R and C fields and the checklist rules (ALWAYS, IF_MARRIED, IF_NOT_UAE; both Emirates ID sides);
 - duplicates (EXISTING_EMPLOYEE, SAME_VENDOR_TWICE, OTHER_VENDOR) on submit and on HR open;
 - HR: PUT /intake/submissions/:id (vendor-field corrections, field names in events), GET /intake/submissions/:id/files/:fileId (streamed, audit row), the photo-criteria and attested-original checks (I16) gating APPROVE, the suggestions for org unit, designation, manager, work email and employee number;
 - IMPORT (R6), the real thing: dry run inside a rolled-back transaction; import one transaction per person through the employee-create service and the employee documents commit path, every field as spec section 2b says (father and mother as family, both emergency contacts, the qualification with its attested certificate, relative in DIEZ in More details, work phone as office extension), documents copied from DIEZ/employee-intake/... into the employee's folder and accepted by the approving HR user, the photo as profile photo, LINK for existing employees, never twice, a failure stays APPROVED with its reason;
 - retention job (R7); round open refused without a mail sender (INTAKE_NO_MAIL_SENDER); the link path masked in request logs; rate limits and the 30-minute lock;
 - GET /test-support/e2e/intake-code/:roundVendorId under the IB4 guards, ZZ_E2E rounds only.
 Tests IK-1 to IK-11, IK-4a and IK-7a against the real database and file storage (not only unit tests), ZZ_E2E rounds and vendors, purged at the end even on failure.
DONE WHEN: every route in spec section 5 answers; every IK test passes against the real database; an approved ZZ_E2E entry imports into an employee who opens in Employees with every checklist document on the Documents tab, the profile photo, both emergency contacts, father and mother, the qualification; then the purge leaves "No test data found".

PART 3: INTAKE SCREENS, COMPLETE (spec section 4, prompt B of docs/EMPLOYEE-INTAKE-PROMPTS.md). Everything INTAKE-UI-report.md doesn't list, including:
 - HR: the round page /app/workforce/intake/rounds/[roundId] (per-vendor link state; Send link with Copy once; Revoke; Add vendors; Open; Close; Export); the review queue with filters, checkboxes, bulk Approve and Send back, Import selected with the dry-run results then Confirm; the entry page /app/workforce/intake/submissions/[submissionId] (vendor data with warnings by field, documents by checklist item opened through the API, the HR fields with suggestions marked, the photo-criteria and attested-original ticks, the match banner, Approve, Send back and Reject with notes, previous and next); the Imports tab with per-person results;
 - vendor: /intake/[token]/employees (list with statuses and HR notes, Add employee, Download template, Upload Excel with per-row results, Upload documents zip with per-file results, Submit ready entries, Sign out); /intake/[token]/employees/new and /[submissionId] (the form as spec 2a in sections, names in capitals, conditional fields, the checklist with client notes and photo criteria, Start from documents and the OCR suggestions with Accept or Change, Download the form to sign, the signed upload and its tick);
 - every state: empty, loading at final height, errors in words for every code in spec section 5, locked link, round closed, offline.
 Tests F-IK1 to F-IK4 in Chromium against the running back end, screenshots at 390 and 1440 px, axe with no serious or critical findings, no sideways scroll at 390 px.
DONE WHEN: F-IK1 to F-IK4 pass end to end, from a new round to an imported employee with documents, in the browser.

PART 4: WHAT HAS BEEN DEFERRED TWICE. Not optional.
 4a. The whole back-end test suite once against DIEZ-BUILD-DB, then purge REPORT: "No test data found" (if not, fix the tests that left data and repeat once).
 4b. IA9a steps 2 and 3 and the VMX rerun (docs/RUNBOOK-MASTER.md section 4.2) in Chromium with the purge-backed personas.
DONE WHEN: the suite has run with its pass and fail counts recorded; IA9a and VMX have a result per persona and per step.

PART 5: CLOSE. Purge REPORT ("No test data found"). docs/reports/MASTER-RUN-21-DEC-E.md in oms-backend, copy in oms-prod-dev/docs/reports/: per part, each DONE WHEN item ticked or not with the reason; commits; every IK and F-IK test with its result; the suite's counts; IA9a and VMX per persona and step; screenshots list; what is left for me in plain words. Then stop.
````

## When it finishes, send me

`MASTER-RUN-21-DEC-E.md`.
