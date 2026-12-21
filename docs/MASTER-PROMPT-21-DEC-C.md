# Master prompt C, 21 Dec 2026: Antigravity does everything

One paste into Antigravity. It covers all of run B (purge, leak, accreditation, storage close-out, scope check, contract fixes, IA9a and VMX) **and** the whole employee intake module (back end and screens). It doesn't stop to ask. It skips only what can't run, writes down why, and carries on.

It replaces pasting `MASTER-PROMPT-21-DEC-B.md` and the intake prompts separately. Those files stay in the repo, because this prompt points into them.

## Before you paste (you, about 10 minutes)

1. **Take a database copy:** a dated copy of DIEZ-BUILD-DB. The run deletes test data, changes vendor accreditation and adds the intake tables.
2. **Put the files in the repos and commit:**

   | File | Where |
   | :--- | :--- |
   | `MASTER-PROMPT-21-DEC-C.md`, `MASTER-PROMPT-21-DEC-B.md`, `MASTER-PROMPT-21-DEC.md`, `RUNBOOK-MASTER.md` | `docs/` in both repos |
   | `EMPLOYEE-INTAKE-21-DEC.md`, `EMPLOYEE-INTAKE-PROMPTS.md` | `docs/` in both repos |
   | `VENDOR-MASTER-18-DEC.md`, `VENDOR-MASTER-PROMPTS.md`, `IA-CONSOLIDATION-16-DEC.md`, `IA-CONSOLIDATION-PROMPTS.md` | `docs/` in both repos |
   | `FILE-STORAGE-S3-21-DEC.md`, `FILE-STORAGE-S3-PROMPTS.md` | `oms-backend/docs/` |
   | `IA8-approved.md` | `oms-prod-dev/docs/reports/` |
   | `qa-02-e2e-purge-v2.sql`, `qa-03-e2e-purge-v3.sql`, `intake-01-tables.sql`, `ib-02-scope-check.sql` | `oms-backend/docs/sql/` |
   | `Outsourced_Employee_Data_Template.xls`, `DIEZ - Outsourced Employees Required Documents Check List.docx`, `DIEZ - Outsource Personal Information Form.docx` | `docs/client/` in both repos |

3. **Check `oms-backend/.env`:** it should still have the S3 settings, `FILES_PROVIDER=s3`, `E2E_SUPPORT_ENABLED=true`, and the E2E logins. Ideally `E2E_ADMIN_USER` is a separate dev admin account, not the one you use in your own browser, because the tests end its oldest session.
4. **Check dev mail:** make sure dev mail goes somewhere (a sender or a mail sink). Without one, intake rounds can't open, though the tests still work.
5. **Make sure nothing else is running tests** against DIEZ-BUILD-DB, and the VPN is up. Open both repos in Antigravity's workspace.

## The prompt (paste into Antigravity)

````
MASTER RUN C, 21 Dec 2026: everything. Read fully first: docs/MASTER-PROMPT-21-DEC-C.md, docs/MASTER-PROMPT-21-DEC.md (its ALWAYS rules apply to this whole run), docs/MASTER-PROMPT-21-DEC-B.md, docs/EMPLOYEE-INTAKE-21-DEC.md, docs/EMPLOYEE-INTAKE-PROMPTS.md and docs/reports/MASTER-RUN-21-DEC.md. Work through parts 1 to 4 in order, in one go, without asking me anything. When a step can't run, write why in the final report, skip it and whatever depends on it, and carry on with everything else. If a step's commit and report already exist and say PASS, don't redo it; say so and go on.

Allowed in this run that agents normally don't do: execute these author-written SQL files exactly as written, on DIEZ-BUILD-DB only, never edited: qa-02-e2e-purge-v2.sql, ib-02-scope-check.sql, intake-01-tables.sql, qa-03-e2e-purge-v3.sql (all in oms-backend/docs/sql; run the ones with GO batches with a runner that splits on GO). Edit oms-backend/.env only where a step says so, never printing a value. Restart the dev servers. No other schema change.

PART 1: RUN B. Phases 1 to 7 of the prompt in docs/MASTER-PROMPT-21-DEC-B.md, exactly as written there: purge v2 and its REPORT; delete the test data under its conditions; stop the leak for good (full back-end suite, then REPORT must say "No test data found"); accreditation under the exact rule; file storage close-out (retention deletes through storage, verify, retire local disk, S-6); the scope check; phase 7a contract fixes and 7b IA9a and the VMX rerun. Write its phase 8 report, docs/reports/MASTER-RUN-21-DEC-B.md, before going on.

PART 2: INTAKE BACK END. Prompt A of docs/EMPLOYEE-INTAKE-PROMPTS.md, exactly as written, in oms-backend: intake-01-tables.sql then qa-03-e2e-purge-v3.sql (their grids into docs/reports/INTAKE-SQL-report.md); the audit; the module; link security; the client's fields and rules (spec section 2a) and the employee-record mapping (spec section 2b); documents, Excel (the client's own .xls too) and zip; OCR; the Personal Information Form PDF; import; retention; the test-only code route; tests IK-1 to IK-11, IK-4a and IK-7a. Report docs/reports/INTAKE-BACKEND-report.md. Then restart the back end on the latest commit.

PART 3: INTAKE SCREENS. Prompt B of docs/EMPLOYEE-INTAKE-PROMPTS.md, exactly as written, in oms-prod-dev, against the running back end: the menu, the management pages, the vendor link pages, the states, and tests F-IK1 to F-IK4. Where the screens and the back end differ, fix the front end to the back end, unless the back end contradicts docs/EMPLOYEE-INTAKE-21-DEC.md; then fix the back end and commit it separately. Report docs/reports/INTAKE-UI-report.md.

PART 4: CLOSE. Run the purge REPORT one last time: it must say "No test data found" (if not, name the tests that left data and fix them). Then write docs/reports/MASTER-RUN-21-DEC-C.md in oms-backend, with a copy in oms-prod-dev/docs/reports/:
 - one line per phase and step of parts 1 to 3: commit hash, PASS / FAIL / SKIPPED / DEFERRED, and why;
 - the numbers: purge (rows removed per table), the leak (which tests, what changed), accreditation before and after, storage (retention change, verify, local disk retired yes or no, the local folder counts), the scope-check grids in short, IA9a and VMX per persona and step, intake (tables made, checklist rows and the document type each imports as, tests passed and failed);
 - the answers to the intake spec's open items 1, 2 and 6 from the code;
 - what is left for me, in plain words.
Then stop.
````

## While it runs

Nothing to do. Each part writes its report in `docs/reports/` as it finishes, so you can watch progress there.

## When it finishes, send me

`MASTER-RUN-21-DEC-C.md`. I'll ask for the part reports (`MASTER-RUN-21-DEC-B.md`, `INTAKE-SQL-report.md`, `INTAKE-BACKEND-report.md`, `INTAKE-UI-report.md`) if something needs a closer look.

## Still with you afterwards

- **Vendors page:** give each vendor you need an administrator, then upload and accept its 5 company documents.
- **Client questions:** confirm which intake fields are optional, and whether they want address, languages, blood group, or spouse and children at intake.
- **Real vendors:** create the vendors that will get intake links, if they aren't in the vendor master yet.
- **Optional:** turn on bucket versioning in the iDrive console, and delete the orphaned local folder `storage/employees`.
