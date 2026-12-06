# Identity and organisation clean-up on the main database (18 Nov 2026)

The employee, user and organisation clean-up (prompts II2 and later of `EMPLOYEE-USER-ORG-INTEGRATION.md`) was run on the rehearsal copy, not on the main development database `DIEZ-BUILD-DB`. This file brings the same changes to the main database by **running the same scripts there**. Nothing is copied across from the rehearsal copy.

**Decided 18 Nov**
1. The 6 Nov decisions stand, including **delete every requisition** (the 11 real drafts too).
2. The rehearsal copy is **kept as the undo point**, together with today's dated copy of the main database. Neither is on `ALLOWED_DB_NAMES`.
3. The requisition test world (test people, the test organisation, budget fixtures, stand-in approvers on the DAFZA units, budget periods) is taken out before the clean-up and loaded again after it with its own scripts.

## What you do

**Before MC0**
1. Make sure nobody is using the development app.
2. Take a dated copy of the main database (the same copy script as before). Its name must start with `DIEZ-BUILD-DB-before-identity-` and carry today's date; the clean-up script checks that a copy dated today exists.
3. Make sure the back end's `ALLOWED_DB_NAMES` contains `DIEZ-BUILD-DB` and **does not** contain the rehearsal copy or any `before-identity` copy.
4. Make sure `DB_ADMIN_*`, `E2E_ADMIN_USER`, `E2E_ADMIN_PASSWORD` and `E2E_PERSONA_PASSWORD` are set in the back end's environment.
5. Paste **MC0**. It changes nothing. Send me its report.

**Before MC1 (MC0 done 18 Nov)**
6. Do **not** re-run `requisition-flow-05-cleanup.sql` with `@drop_filled_user_columns = 1`; MC1 removes those two columns the proper way.
7. Paste **MC1**. It may stop once for you to run a SQL file (II5), and it stops before the contract step (II11) for you to answer "apply".

## Prompts

Each prompt starts with the house rules block of `EMPLOYEE-USER-ORG-INTEGRATION.md` section 13.2, then the block below.

### MC0. Compare the main database with the rehearsal copy (read-only) 🛑

````
[IDENTITY HOUSE RULES, section 13.2 of EMPLOYEE-USER-ORG-INTEGRATION.md]

TASK MC0: FIND OUT WHAT THE REHEARSAL COPY HAS THAT THE MAIN DATABASE DOES NOT. Read-only. Change nothing in either database or in the code. Write docs/reports/MC0-report.md (counts, codes and object names only; row-level output only in docs/evidence/identity/private/). Commit only the report.

The main database is DIEZ-BUILD-DB. The rehearsal copy is the DIEZ-BUILD-DB-rehearsal-* database the II2 report names; print its exact name.

1. IDENTITY STEPS. From the reports in docs/reports/ and the scripts in oms-backend/scripts/identity and db/migrations, list every identity prompt (II1 to II12) that was run, and say for each on which database it ran (rehearsal, main, or both). Then prove it from the databases themselves, for each step: the schema objects it creates (columns, constraints, views, triggers, indexes: compare sys.columns, sys.objects, sys.indexes, sys.check_constraints, sys.foreign_keys between the two databases for the schemas auth, employee, masters, zz_cleanup) and the data it leaves (zz_cleanup.manifest row counts by table; the worksheet tables zz_cleanup.cls_* with their decision counts).
2. SCHEMA DIFFERENCE. One table: object | in main | in rehearsal | which identity step made it. Separately, list the objects that are in main but NOT in rehearsal (the requisition flow work since 9 Nov: requisition-flow files 01 to 05, fixtures); these must survive.
3. DATA DIFFERENCE. For each table of spec section 11 Group A, and for requisition.tbl_Requisitions, approval.tbl_Instances, auth.tbl_Users, employee.tbl_Employee, masters.tbl_Org_Unit, vendor.tbl_Vendors: the row count in each database.
4. THE TEST WORLD IN MAIN. Count what the requisition flow's scripts own in main: the zz_e2e test people, the ZZ_E2E units, budget lines and categories, the fixture masters, the stand-in heads and route owners of the dev seed, the budget periods of the periods dev seed, and the requests of the test people. Confirm that each has a cleanup or restore script and print the npm script names: dev-seed:restore, dev-seed:periods-restore, fixtures:routing-clean, fixtures:clean, fixtures:requests-clean, and the persona seed's own cleanup.
5. WHAT THE 6 NOV DECISIONS WOULD DO ON MAIN TODAY. Do not build the worksheet. From the decisions.csv in docs/evidence/identity/private/ and the current data in main, estimate per entity: units, employees, logins, vendors and requisitions that would be deleted, kept, or are new since the rehearsal and so have no decision yet. List the administrator-role logins that would be deleted (private pack only).
6. THE SCRIPT ITSELF. Show that scripts/identity/cleanup-demo-data.ts reads its target database only from the environment, refuses a database not on ALLOWED_DB_NAMES, refuses without a copy dated today, and that ALLOWED_DB_NAMES currently holds DIEZ-BUILD-DB and no rehearsal or before-identity copy (print names only). Say whether the script has changed since the rehearsal run (git log on the file).
7. PLAN. A numbered list of exactly what MC1 must run on main, in order, with the command for each step (identity steps, schema files, data scripts), and anything that must be decided before it.

Report and STOP.
````

### What MC0 found (18 Nov)

| Finding | Consequence |
| :--- | :--- |
| The clean-up itself (II1 worksheet, II2 deletion) **already ran on the main database on 9 Nov**: both databases hold the same worksheet decisions and the same 7,144-row deletion manifest; main has 1 employee and 146 real units, like the rehearsal | **Do not run the clean-up script again.** Today it would only delete the requisition test world, which is ours and needed |
| II3, II4 and II6 ran on both | Nothing to do |
| **II5** (identity provisioning: invitation delivery and portal batch tables) ran on the rehearsal only | Run on main |
| **II11** (contract phase: move any password still on `auth.tbl_Users` into `auth.tbl_Local_Credentials`, drop `employee_id`, `password_hash` and `IX_Users_EmployeeID`, validate constraints) ran on the rehearsal only | Run on main. This is the right way to remove those two columns: **do not** re-run `requisition-flow-05-cleanup.sql` with `@drop_filled_user_columns = 1`, which would drop the passwords without moving them |
| II7 to II10 and II12 are code and tests; the code is the same for both databases | Nothing to do in the database |
| The identity integrity view returns 28 rows on main (0 on the rehearsal), among them `PASSWORD_IN_TWO_PLACES`: something still writes `tbl_Users.password_hash`, most likely the test-persona seed | The writer must be fixed before II11 drops the column, or the seed breaks |
| `masters.tbl_Org_Unit_Manager` has 0 rows on main, the budget periods seed shows 0, and main has 3 requisitions where BG0 counted 82 and BG1 left 11 | The routing data the requisition flow needs (unit heads, stand-in approvers, periods) is not loaded right now, so a request cannot route. Reload it, and explain the counts |

### MC1. Bring the missing identity steps to main and reload the routing data 🛑

````
[IDENTITY HOUSE RULES, section 13.2 of EMPLOYEE-USER-ORG-INTEGRATION.md]

TASK MC1: APPLY II5 AND II11 TO DIEZ-BUILD-DB AND MAKE THE REQUISITION FLOW ROUTE AGAIN. Read MC0-report.md. The clean-up script (cleanup-demo-data.ts) is NOT run: MC0 proved it already ran on main on 9 Nov. Decision of 18 Nov: requisitions may be deleted; the rehearsal copy and today's before-identity copy are kept and never touched.

0. GUARDS. Print the connected database name (must be DIEZ-BUILD-DB) and the name and state of today's DIEZ-BUILD-DB-before-identity-* copy (ONLINE, dated today; if not, STOP and ask the user). Run npm run check:readiness and keep the output as "before".

1. EXPLAIN THE COUNTS (read-only). BG0 counted 82 requisitions (60 completed, 18 drafts, 4 submitted) and BG1 left 11; MC0 counts 3. masters.tbl_Org_Unit_Manager has 0 rows although FX3 and BG2 loaded unit heads. Find out from git history, the reports and the scripts' own logs which command removed them, and say it. If you cannot tell, say so.

2. THE PASSWORD WRITER. Search oms-backend (src, scripts, test, db) and oms-prod-dev for every write to auth.tbl_Users.password_hash or auth.tbl_Users.employee_id. Change each writer to the place the identity design uses (credentials in auth.tbl_Local_Credentials; the employee link in linked_employee_id). The persona seed keeps its rules (compare before writing, password from E2E_PERSONA_PASSWORD). Show the search finding nothing afterwards.

3. II5 ON MAIN. Run the identity provisioning schema step exactly as it was run on the rehearsal (the same script or SQL file and flags the II5 report names). If it is a SQL file, STOP, name it, and wait for the user to run it. Afterwards show the three tables, the index, keys and checks exist, matching the rehearsal (object names may differ only in system-generated suffixes).

4. II11 ON MAIN. Dry run of the contract step exactly as on the rehearsal (scripts/identity/contract-identity.ts or the SQL the II11 report names): print how many password values it would move to auth.tbl_Local_Credentials and how many it finds already there, and the objects it would drop. STOP and wait for the user to answer "apply". Then apply, and show: the two columns and the index are gone, untrusted check constraints and foreign keys are 0, and every login that had a password before still has exactly one credential row.

5. RELOAD THE ROUTING DATA, each run twice (the second run changes 0 rows): the persona seed with --only for every test person the requisition flow uses (R1, R2, R3, LM, BO, BO2, PRH, TECHH, the HR head, FINH, MO, NO, D, H), fixtures:load, fixtures:routing-load, dev-seed:load, dev-seed:periods-load. Then fixtures:requests-clean (removes leftover test requests). Print masters.tbl_Org_Unit_Manager rows by unit code afterwards.

6. CHECKS. npm run check:readiness: same as "before" (or better). SELECT from auth.vw_Identity_Integrity: list every remaining row by problem code; each must be explained by a test person being a login without an employee (an allowed identity exception) or it is a defect to fix. Log in as the development administrator and as R1 through the real login endpoint (status codes only). Run the requisition submit end-to-end file's full-chain test for route X once and print its summary line.

7. REPORT docs/reports/MC1-report.md (one page): item 1's answer, the writers changed, II5 and II11 results, reload counts, integrity view result, readiness before and after, the smoke result. Commit (one per checkout changed). STOP.
````

## If something goes wrong

- **Before step 5 applies:** nothing has been deleted; fix and run again.
- **During the apply:** it is one transaction; a failure rolls everything back.
- **After the apply, if the result is wrong:** restore today's `DIEZ-BUILD-DB-before-identity-*` copy over the main database. The rehearsal copy stays as a second reference.