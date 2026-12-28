# DIEZ OMS · Master runbook

**Last updated:** 21 Dec 2026, 17:15 Dubai (employee intake run order: section 4b). **Next run: `MASTER-PROMPT-21-DEC-B.md`** (one paste into Antigravity). It unblocks the purge and finishes what the first master run (`MASTER-PROMPT-21-DEC.md`, report `MASTER-RUN-21-DEC.md`) couldn't. **This is the only runbook to follow.** The step table and prompts in section 4 are the reference both master prompts follow.

**Tools:** Antigravity runs everything through the master prompts (`oms-backend` and `oms-prod-dev`), including my SQL files exactly as written. Files I write live in the Project under `claude/`.

---

## 1. Where things stand

| Series | State |
| :--- | :--- |
| KSCR integration, org cleanup, requisition revision 10 | Done |
| IA (page consolidation) IA0–IA9, IB1, IB2 | Built. IA9a step 1 (accessibility) done; the proof per role waits for the purge (run B) |
| `ia-01-self-service-permissions.sql` | Run ✅ |
| Vendors: `vendor-master-01.sql`, VM0, VMB1, VMB2, VMU1, VMU2 | Built ✅. Routes answer 200. Accreditation not applied yet (54 ZZ test vendors in the way) |
| VMX (vendor end-to-end) | Waits for the purge (run B) |
| Test-data purge | IB4 endpoint built ✅. Purge REPORT **Blocked** on 21 Dec (two-column key table; candidate files above candidates). Fixed in `qa-02-e2e-purge-v2.sql` (run B) |
| File storage → S3 (iDrive e2, dev and test only) | S3 driver built and live ✅: new uploads go to `outsource-management-system/DIEZ/`. Dev never had FTP: it used local disk, and its only file rows are 133 test files (spec S7). Run B purges them, moves retention deletes into the storage layer (S8) and retires local disk |
| Scope check (`ib-02-scope-check.sql`) | Not run yet (file wasn't in the repo); run B runs it |
| **Employee intake** (new, 21 Dec) | Spec `EMPLOYEE-INTAKE-21-DEC.md`, SQL `intake-01-tables.sql` and `qa-03-e2e-purge-v3.sql`, prompts `EMPLOYEE-INTAKE-PROMPTS.md`. To ship today |

**Decisions in force today:** vendors M1–M9 (`VENDOR-MASTER-18-DEC.md`): accreditation is automatic and applies straight away (M8); DEMO-PM-01..10 stay as dev vendors (M9). IA D6–D13 and D11a (`IA-CONSOLIDATION-16-DEC.md`, `IA8-approved.md`). Test data is removed by the purge (18 Dec). Employee intake I1–I9 (`EMPLOYEE-INTAKE-21-DEC.md`). File storage S1–S9 (`FILE-STORAGE-S3-21-DEC.md`): iDrive e2 for dev and test only, bucket `outsource-management-system`, root folder `DIEZ/`; local disk retired once verified; retention deletes through the storage layer.

## 2. Rules that always apply

- Credentials only in environment variables; never in code, logs, reports, screenshots or commits. People shown by displayName only.
- Agents never write or change OMS schema. SQL files are mine; in the master runs Antigravity may execute the ones named in the prompt, exactly as written.
- Test data is ZZ_E2E (vendors: code starting ZZ) and must be gone after every run. No demo data stays, except D6 (four dashboard views) and M9 (DEMO-PM vendors).
- History tables are append-only. Keep who and when (updated_by, updated_at) wherever data changes.
- Bucket keys (`S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`) only in environment variables. Nothing on an FTP server or in the local storage folder is deleted by the app. In the bucket, deletes only under `_staging/`, `_test/`, `_health/`, and retention deletes of candidate files whose retention is due (S8).

## 3. Files that must be in the repos

| File | Where |
| :--- | :--- |
| `RUNBOOK-MASTER.md`, `MASTER-PROMPT-21-DEC.md`, `MASTER-PROMPT-21-DEC-B.md` | `docs/` in both |
| `VENDOR-MASTER-18-DEC.md`, `VENDOR-MASTER-PROMPTS.md` | `docs/` in both |
| `IA-CONSOLIDATION-16-DEC.md`, `IA-CONSOLIDATION-PROMPTS.md` | `docs/` in both |
| `IA8-approved.md` | `oms-prod-dev/docs/reports/` |
| `FILE-STORAGE-S3-21-DEC.md`, `FILE-STORAGE-S3-PROMPTS.md` | `oms-backend/docs/` |
| `qa-02-e2e-purge-v2.sql`, `qa-03-e2e-purge-v3.sql`, `intake-01-tables.sql`, `ib-02-scope-check.sql`, `storage-01-s3.sql` | `oms-backend/docs/sql/` |
| `EMPLOYEE-INTAKE-21-DEC.md`, `EMPLOYEE-INTAKE-PROMPTS.md` | `docs/` in both |
| The client's three intake files | `docs/client/` in both (names in 4b) |

---

## 4. The order from here

**Now, two things:** run B (below), and employee intake (section 4b: Codex starts now, Antigravity after run B).

**Run B: `MASTER-PROMPT-21-DEC-B.md`.** Its phases: purge v2 → delete the test data → stop the leak (full test suite, then REPORT must be empty) → accreditation → storage close-out (retention through storage, verify, retire local disk) → scope check → IA9a and VMX → one report.

**Stays with you after run B:**
1. On the Vendors page, give each vendor you need an administrator; upload and accept its 5 company documents so it can be picked in step 1 again.
2. Optional: turn on bucket versioning in the iDrive e2 console.
3. Optional: delete the orphaned local folder `storage/employees` (encrypted test leftovers, no database rows point at them).

### 4b. Employee intake: the run order

| # | Who | What | Waits for | Send me |
| :--- | :--- | :--- | :--- | :--- |
| 1 | You | Copy into the repos and commit: `EMPLOYEE-INTAKE-21-DEC.md` and `EMPLOYEE-INTAKE-PROMPTS.md` into `docs/` of both repos; `intake-01-tables.sql` and `qa-03-e2e-purge-v3.sql` into `oms-backend/docs/sql/`; the client's three files into `docs/client/` of both repos, named `Outsourced_Employee_Data_Template.xls`, `DIEZ - Outsourced Employees Required Documents Check List.docx`, `DIEZ - Outsource Personal Information Form.docx` | — | |
| 2 | You | Check that dev mail goes somewhere (a sender or a mail sink). Without one, rounds can't open; the tests still work through the test-only code route | — | |
| 3 | Codex | **Prompt B** of `EMPLOYEE-INTAKE-PROMPTS.md`: the screens. Starts now; back-end tests stay DEFERRED until step 5 | 1 | |
| 4 | Antigravity | **Prompt A**: runs `intake-01-tables.sql` and `qa-03-e2e-purge-v3.sql`, then the back end, OCR, Excel, the form PDF, import, retention, tests | 1, and run B finished | `INTAKE-SQL-report.md`, `INTAKE-BACKEND-report.md` |
| 5 | You | Restart the back end on the latest commit | 4 | |
| 6 | Codex | If prompt B finished before step 5: "Rerun every DEFERRED intake test now that the back end is up, fix the front end where the contract differs, and update docs/reports/INTAKE-UI-report.md" | 5 | `INTAKE-UI-report.md` |
| 7 | You | Confirm with the client: which fields are optional (spec 2a, open item 5) and whether address, languages, blood group, spouse and children are wanted at intake (open item 7) | any time | Their answers |

One tool only? Use **prompt C** (Antigravity does steps 3 to 6 in one go, after run B).

### Done in the first master run (21 Dec)

IB4 (purge endpoint, reactivation fix), `storage-01-s3.sql`, ST0, ST1, the switch to `FILES_PROVIDER=s3`, ST2's scripts (dry run: the 133 test files have no bytes), IA9a step 1. The task texts below (4.1 to 4.5) stay as reference; run B points into them where it needs to.

### 4.1 IB4 (done)

See `MASTER-RUN-21-DEC.md` and `IB4-report.md`.

### 4.2 IA9a, then the VMX rerun (run B, phase 7)

````
FRONTEND RULES and FAST UI TESTS of docs/VENDOR-PORTAL-PROMPTS.md, the IA block of docs/IA-CONSOLIDATION-PROMPTS.md and the VENDORS block of docs/VENDOR-MASTER-PROMPTS.md in force. Credentials only from the environment, never printed. No passwords, tokens or personal data in code, screenshots, reports or commits.

TASK IA9a (needs IB4: POST /test-support/e2e/purge answers REPORT with the admin login; if not, do step 1 only, mark the rest DEFERRED and go on to VMX's build checks).
1. Fix the IA9 findings: scroll focus on Home, Sourcing, Requests, Grades; contrast on Approvals, Employees, Requests, Organization, requisition settings, Leave and Budget setup; label mismatches on Organization, New request, employee detail and the Budget select; ARIA on Requests and Grades; unnamed and nested controls on Users; headings on Leave and Budget setup. Find why employee detail is over the page budget; fix it if it's front-end, otherwise report the slow call.
2. ia-proof.setup.ts: at the start call the purge (REPORT, then DELETE if Ready; if Blocked, report and stop the persona part). Create the personas of IA9 step 5 through the real APIs with the admin login: usernames starting ZZ_E2E_, emails ending .test, unit codes starting ZZ_E2E_, employee codes starting ZZ_E2E_, vendor code starting ZZ_E2E_, password from E2E_PERSONA_PASSWORD. Never act on a real request, employee or vendor. In teardown, always (even on failure) call the purge with DELETE and assert its status; report it.
3. Rerun IA9 step 6 for every persona. Update docs/reports/IA-series-summary.md.
Commit "ia: IA9a accessibility, personas and proof". Report docs/reports/IA9a-report.md.

TASK VMX rerun (docs/VENDOR-MASTER-PROMPTS.md; the first run on 18 Dec was all DEFERRED). Before it:
- Check GET /vendors and GET /vendors/:id/documents answer with the admin login. If they 404, compare the paths with the back end's controllers (docs/reports/VM0-report.md, VMB1-report.md, VMB2-report.md); if the paths differ, fix the front end to the real ones; if the routes aren't there at all, STOP and say so (the back-end server may need restarting on the latest commit).
- Logins: reuse IA9a's persona setup (Procurement, department head, section head, the approvers), not separate environment logins.
- Vendor users: the administrator is added by DIEZ with a temporary password (E2E_PERSONA_PASSWORD), signs in, changes it through POST /auth/change-password (the route VMB2 added) and reaches the portal. The colleague is invited; if there is no DEV mail sink, finish the invitation with the existing admin activation tool; if neither exists, mark only that sub-step DEFERRED and let the administrator do the upload.
- Documents and CV: generate small synthetic files at run time (a one-page PDF per requirement, no real data), never committed.
- The purge: REPORT, then DELETE if Ready, at the start; DELETE in teardown even on failure; result in the report.
Write docs/reports/VM-series-summary.md and update docs/reports/BUILD-18-DEC-frontend.md.
````

### 4.3 to 4.5 File storage (ST0 to ST3)

Task texts in `FILE-STORAGE-S3-PROMPTS.md`. ST0, ST1 and ST2's scripts are done; run B phase 5 replaces ST3 (local disk retired instead of FTP, spec S7).

---

## 5. What to check yourself

- **After run B:** the vendor list shows no ZZ vendors; DEMO-PM-01..10 and EFS say "Not accredited yet".
- Sign in as an outsourced employee and as a section head (real logins): each sees My space; the section head's Home opens on the Section head view; no Needs you on Home.
- Upload a document to an employee and open it: it works. In the iDrive console, `DIEZ/` holds objects with id names (`.bin`), never a file name.
- The health page is green and says "File storage".
- **Vendors:** "Add user" offers an invitation or a temporary password (changed at first sign-in, within 72 hours). When the 5 documents are accepted, the header says "Accredited" and the licence date fills itself.

## 6. Later (not scheduled)

| Item | Why | Next step |
| :--- | :--- | :--- |
| IB3: one scope rule | Nine services (request list, request flow, employee visibility, documents…) read only user unit assignments; the shared function adds role units too, and may give every unit when a role isn't tied to one | Decided by the scope-check grids from run B |
| Type-check errors | 202 in the front end, 193 lines in the back end, all in files these series didn't touch | A cleanup prompt when you want it |
| `employeeId` in User Management | Still holds the employee code there; IB2 left it so the screens keep working | Rename to `employeeCode` in a cleanup |
| Leave in My space | Employees hold no leave permission, and the existing ones are company-wide | A small SQL file with SELF-class leave permissions when leave is in scope |
| Role dashboards (D6) | Four views still on sample data | Your team wires them |
| Budget screens; request documents, amendments, clarifications | Hidden until real (D7, IA0) | Their own series |
| Production file storage | iDrive (London) is for dev and test only (S1). Production needs in-country storage: an S3-compatible store in the UAE works with the same driver; Azure Blob needs a driver | Decide with DIEZ IT before go-live |
| Employee file moves | The guard trigger refuses changes to storage columns (S9) | A SQL file of mine, only if a move is ever needed |
| Vendors later | Self-registration, vendor change requests, service charges per grade, four-eyes on DIEZ uploads | Spec section 8 |

## 7. Older runbooks (reference only)

`RUNBOOK-18-DEC-BUILD.md`, `RUNBOOK-18-DEC-VENDORS.md`, `RUNBOOK-16-DEC-IA-UI.md`, `RUNBOOK-16-DEC-IA-BACKEND.md`, and the earlier dated runbooks.
