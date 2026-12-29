# Admin hierarchy: build runbook (28 Dec 2026)

Spec: `SUPERADMIN-HIERARCHY-28-DEC.md` (parts 1 to 6). SQL: `admin-01-hierarchy.sql`. Decisions of 28 Dec:
- **D1:** the platform account is hidden from lists, and audit shows "Platform support".
- **D2:** the role names are Platform owner (`PLATFORM_OWNER`) and Super administrator (`SUPER_ADMIN`).
- **D3:** James gets a new employee record in DIEZ's HR unit.
- **D4:** `SYSTEM_ADMIN` is retired.

## Before the first paste (you)

1. Copy into `docs/` of both repos (`oms-backend`, `oms-prod-dev`): this runbook and `SUPERADMIN-HIERARCHY-28-DEC.md`. Copy `admin-01-hierarchy.sql` and `admin-02-permissions.sql` (and `admin-03-scope.sql` once the author sends it) into `oms-backend/docs/sql/`. Commit.
2. Only one Antigravity conversation at a time in these folders. Festival tasks wait until this runbook replies "Hierarchy built and proven".

## The line (same every time, in a new conversation)

````
Read docs/ADMIN-HIERARCHY-RUNBOOK.md. Do the first task in its order table whose report doesn't have all three: PASS on its first line, the line "Run from docs/ADMIN-HIERARCHY-RUNBOOK.md" on its second line, and every REQUIRED EVIDENCE line of that task with real values. Do that one task, following the RULES in this file, write its report with those first two lines, then stop. If all have them, reply "Hierarchy built and proven".
````

## Order

| # | Task | What | Needed by |
| :--- | :--- | :--- | :--- |
| 1 | SA0 | Read-only: test the security findings S1 to S7 on the running system; list what the hierarchy needs | Tue 29 Dec |
| 2 | SA1 | Close every hole SA0 proved, each with a test that fails before and passes after | Wed 30 Dec |
| 3 | SA2 | Run `admin-01-hierarchy.sql`; the rank rules, the Platform unit, hidden accounts, audit "Platform support", platform permissions on jobs, hidden settings API; the two accounts | Fri 1 Jan |
| 4 | SA3 | Platform pages and the platform dashboard | Mon 4 Jan |
| 5 | SA4 | The Super administrator dashboard | Tue 5 Jan |
| 6 | SA5 | The proofs: escalation attempts, visibility, switches, jobs | Wed 6 Jan (before UAT) |
| 7 | SA6 | Finish the security fixes SA1 left: S7, leave setup, salary, vendor tokens, live proof | Tue 29 Dec |
| 8 | SA7 | Finish SA2: no role-code checks left, live escalation tests, the scope function's definition for admin-03 | Wed 30 Dec |
| 9 | SA8 | Run admin-03 (from the author); the browser proofs SA3 to SA5 never ran | Mon 4 Jan |

**Added 28 Dec, after the first run:** SA3, SA4 and SA5 count as built; their proofs are done by SA8, so don't redo them. SA0 to SA5 are skipped by the line; it starts at SA6.

## RULES

- **Base rules:** the ALWAYS rules of `docs/MASTER-PROMPT-21-DEC.md` apply:
  - credentials only from environment variables;
  - no personal data in reports, with people shown as display names;
  - data writes only through services;
  - ZZ_E2E test data that cleans itself up;
  - development database only.
  Print `DB_NAME()` before any database step.
- **Schema:** the only SQL you may run is the author's `docs/sql/admin-0x-*.sql` files, exactly as written, each only in the task that names it. No other schema change; if you need one, stop and say so.
- **Real back end, no mocks:**
  - every flow test runs against the full back end (AppModule) and DIEZ-BUILD-DB, in Chrome;
  - no `page.route` or other API mocks, no temporary preview routes, no isolated Nest module.
- **Clean-up only through the purge:** clean up test data only through `POST /test-support/e2e/purge`. Never switch a trigger off yourself, and never delete rows directly.
- **Real accounts are untouched:** never change a real person's account or employee record, except the two named in this runbook (the platform owner and James), and those only through services.
- **Commit before you report:** the report names the commit; uncommitted work doesn't count.
- **The push check passes:**
  - when a task adds or changes a route, regenerate `baseline/routes.txt` and `baseline/openapi.json` with the snapshot script, list the route changes, and commit them with the task;
  - `pnpm run verify:structure` passes at the end of every task;
  - never use `--no-verify`, and never skip, delete or weaken a test.
- **Permissions, not role names:** the code checks permissions (and rank, for the rules in spec 2.2), never a role code such as `'SUPER_ADMIN'`.
- **Words on screen:** sentence case, no raw codes, the role names "Platform owner" and "Super administrator".
- **Evidence means it ran (added 28 Dec):** an evidence line that says "pending", "not executed", "deferred", "requires restart" or names only a file instead of a result means the task is not done: its report must say FAIL. Restart the dev servers yourself (back end and front end, on the latest commits) whenever a check needs them; that is part of the task.
- **Unit tests with mocks don't prove a security rule.** Every refusal (401, 403, 404) and every "can't see" is proven against the running back end with real ZZ_E2E users and tokens.
- **Solve problems inside the task.** Stop only for a missing environment variable or a back end that isn't running.

## SA0. Test the findings, list what the hierarchy needs (read-only)

````
TASK SA0. RULES apply. Change nothing in code or data, except to write docs/reports/SA0-report.md (and ZZ_E2E test users made and purged through the services, if a check needs one). Read SUPERADMIN-HIERARCHY-28-DEC.md part 1.
1. For each finding S1 to S7, call the running back end:
   - S1: every route listed there, without a token (expected 401);
   - S2: role assign and remove, as a ZZ_E2E user without USER.ROLE.ASSIGN (expected 403);
   - S3: every HR intake route, as a ZZ_E2E user without INTAKE_MANAGE (expected 403);
   - S4: both job routes, as a ZZ_E2E user with no permissions (expected 403);
   - S5: /auth-test/*, /test-support/e2e/*, /dev/kit with E2E_SUPPORT_ENABLED unset (expected 404), the festival admin page (is the "Test Jan 1" button there?), KSCR /metrics without a token;
   - S6: for each duplicated route, which handler actually answers (file and line) and which guard runs;
   - S7: the budget, attendance, work-report and outsourced-team routes, as a signed-in ZZ_E2E user with no permissions.
   One line per route with the real status code.
2. Hierarchy facts, with file paths and line numbers:
   - the roles with their active holder counts and permission counts;
   - every place in code that compares a role code ('SUPER_ADMIN', 'SYSTEM_ADMIN', 'ADMIN' or any other), or uses isSuperAdmin or a '*' permission;
   - where org scope is worked out (the function or functions), what a role assignment with a NULL org_unit_id means, and every query that reads "all units" or bypasses scope (EMPLOYEE_VIEW_ALL, REQUISITION_VIEW_ALL and similar);
   - where user lists, pickers and approver lists are queried;
   - how audit rows show the actor;
   - whether MFA exists;
   - the menu lock-out guard that names the system administrator role;
   - the HR unit (org code) where James's record should go;
   - what the employee-create service needs for a person in a top-level unit with no manager.
REQUIRED EVIDENCE:
  S1: <routes tested> → 401 = <n>, other = <list with codes>
  S2: role assign without permission → <code>
  S3: intake HR routes without INTAKE_MANAGE → 403 = <n>, other = <list>
  S4: <route> → <code> (each)
  S5: auth-test <code>; test-support <code>; /dev/kit <code>; Test Jan 1 button = <present|absent>; KSCR /metrics <code>
  S6: one line per duplicate: <route> answered by <file:line>, guard <name>
  S7: <area> → <codes>
  ROLE CHECKS IN CODE: <count> (listed with file:line)
  SCOPE: resolved in <file:function>; NULL org_unit_id means <meaning>; all-units queries = <count> (listed)
  MFA: <exists|not built>
  HR UNIT FOR JAMES: <org code>
  POST-PURGE REPORT: No test data found
````

## SA1. Close the holes SA0 proved

````
TASK SA1. RULES apply. Read docs/reports/SA0-report.md (it must say PASS). For every route SA0 showed with the wrong status:
- S1 and S7: put the right permission on it (create one only if none fits, and only by telling the author in the report, because a new permission needs SQL), or the right scope check. Salary and leave decisions get the same permission and scope checks the other employee data has.
- S2 to S4: apply the guard.
- S5: test routes and /dev/kit answer 404 unless E2E_SUPPORT_ENABLED=true (back end) or NEXT_PUBLIC_DEV_KIT=true (front end); remove the "Test Jan 1" button; KSCR /metrics needs the service token or is bound to the internal network only (say which).
- S6: keep one handler per route, with the strictest guard of the duplicates; delete the dead ones.
For each fix, write a test that fails on the old code and passes on the new one (real back end, ZZ_E2E users). Run the whole intake test set and the F-IK browser tests again at the end, to prove nothing broke.
REQUIRED EVIDENCE:
  FIXED: one line per route: <method path> was <code> now <code> (test <name>)
  NOT FIXED: <route and why, or none>
  INTAKE TESTS: <suites/tests passed>; F-IK1..F-IK4: PASS or FAIL
  ROUTE CHANGES: <list, or none> (baseline updated)
  PRE-PUSH: pnpm run verify:structure passes = yes
  COMMIT: <hash(es)>
  POST-PURGE REPORT: No test data found
````

## SA2. The hierarchy in the back end, and the two accounts

````
TASK SA2. RULES apply. Read SUPERADMIN-HIERARCHY-28-DEC.md parts 2 and 5, and the SA0 and SA1 reports (both PASS).
0. Run docs/sql/admin-01-hierarchy.sql exactly as written. Grids into the report. If its SYSTEM_ADMIN holders grid is not empty, list the holders by display name and stop after step 0 with FAIL "SYSTEM_ADMIN still has holders: author to decide". The author moves them.
1. Rank: a user's rank is the lowest role_rank among their active roles (no role: 1000). Permission resolution: a role with holds_all_permissions = 1 holds every permission, including ones added later.
2. The rules of spec 2.2, enforced in the services (not only the screens):
   - assign or remove a role only if its rank is higher than your own;
   - edit, lock, unlock, reset, invite again, disable or delete a user only if their rank is higher than yours;
   - nobody changes their own roles;
   - the last active Super administrator can't be disabled or lose the role;
   - only PLATFORM_ACCOUNTS_MANAGE may touch rank 0 and rank 10 accounts.
   Each refusal is 403 with a sentence in words ("You can't change an account at your level or above.").
3. Platform unit and accounts:
   - one scope function decides every "all units" or "whole organisation" read: platform units (is_platform = 1) are left out unless the user is rank 0;
   - every query SA0 listed uses it;
   - user lists, pickers, approver lists, role-holder counts, exports and search leave out is_platform_account users for anyone below rank 0;
   - audit and history show the actor of a platform account as "Platform support" to anyone below rank 0.
4. Platform permissions: the /internal/jobs/* routes need PLATFORM_JOBS_RUN instead of SECURITY.ADMIN (SECURITY.ADMIN stays on the security settings). Replace every role-code comparison SA0 found with a permission or rank check. Repoint the menu lock-out guard from the system administrator role to rank 10 (the Super administrator keeps Navigation and Roles and permissions).
5. Hidden settings: a registry (key, label, type, default, limits, whether an environment variable may force it off) for the settings in spec 2.4. GET and PUT /platform/settings (PLATFORM_SETTINGS_MANAGE) with revision and 409, a required reason, and history in platform.tbl_Setting_History. The app reads each switch through one helper: the environment can only force a switch off. Move INTAKE_IMPORT_ENABLED, the festival switch and APP_DISPLAY_NAME behind it, keeping today's values.
6. The accounts, through the services:
   a. Platform owner (the user suyogsanjeevanpp@gmail.com, already made platform owner by the SQL): an employee record through the employee-create service in the Platform unit, employee number PLT0001, designation "Platform owner", DIEZ staff (not outsourced), no manager, no vendor; link it to the user.
   b. James, a new internal user:
      - first name James;
      - last name from SA_JAMES_LAST_NAME if set, else "To confirm";
      - email james@diez.test on DIEZ-BUILD-DB (on any other database, from SA_JAMES_EMAIL, and stop if it isn't set);
      - an employee record in the HR unit SA0 named, through the employee-create service, linked to the user;
      - the role SUPER_ADMIN, scoped to the DIEZ root;
      - an invitation, so he sets his own password (never write a password anywhere).
      His email can be changed only through a PLATFORM_ACCOUNTS_MANAGE call (prove it: James's own attempt is refused, the platform owner's works).
7. Tests (real back end, ZZ_E2E users at ranks 10 and 100 (one rank-100 user also holding USER.ROLE.ASSIGN), purged at the end):
   - escalation refused: rank 10 assigns PLATFORM_OWNER; the rank-100 user with USER.ROLE.ASSIGN gives SUPER_ADMIN; rank 10 edits the platform owner; rank 10 edits another rank 10; anyone changes their own roles; the last super admin is disabled;
   - visibility: as rank 10, the Platform unit, the platform owner's user and employee and his name in audit never appear (users list, employee list and counts, org tree, pickers, exports, audit);
   - jobs: SECURITY.ADMIN alone can no longer run /internal/jobs/*;
   - settings: the history row, the 409, and an environment force-off winning over an "on" value.
REQUIRED EVIDENCE:
  SQL: admin-01-hierarchy.sql grids (roles with ranks; SYSTEM_ADMIN holders = none; Platform unit top-level)
  RANK RULES: one line per refusal with its status and sentence
  VISIBILITY AS RANK 10: users list <n> without the platform owner; employees count excludes PLT0001 = yes; org tree without Platform = yes; audit actor shown as "Platform support" = yes
  JOBS: SECURITY.ADMIN only → 403 on /internal/jobs/retention; PLATFORM_JOBS_RUN → 200
  SETTINGS: PUT with a reason → history row = 1; stale revision → 409; INTAKE_IMPORT_ENABLED=false in env with the setting on → off
  PLATFORM OWNER: employee PLT0001 linked = yes
  JAMES: user created, employee in <HR org code>, role Super administrator scoped to DIEZ root, invitation sent = yes; email change by James → 403, by platform owner → 200
  ROLE CHECKS LEFT IN CODE: 0
  ROUTE CHANGES: <list> (baseline updated)
  PRE-PUSH: pnpm run verify:structure passes = yes
  COMMIT: <hash(es)>
  POST-PURGE REPORT: No test data found
````

## SA3. Platform pages and dashboard

````
TASK SA3. RULES apply, plus FRONTEND RULES of docs/VENDOR-PORTAL-PROMPTS.md (tokens only, existing components, 44 px controls, keyboard, 390 and 1440 px, axe). Read spec parts 3.1 and 4 and the SA2 report (PASS).
1. Back end:
   - GET /platform/dashboard (PLATFORM_DASHBOARD_VIEW): the panels of spec 3.1, each from real data;
   - health: checks of the database, S3 (a read of _health/), mail (the transport's verify), OCR and KSCR, with time and result;
   - jobs: last run, result, duration and next run for the 11 jobs (record runs if they aren't recorded today: a job-run log through a service; if that needs a table, stop and tell the author);
   - queues and 5xx counts;
   - the integrity checks.
   Also POST /platform/jobs/:name/run (PLATFORM_JOBS_RUN, with a reason, audited) and GET /platform/diagnostics/permissions?userId=&permission= (PLATFORM_DIAGNOSTICS_VIEW: why this user has or lacks it, step by step).
2. Front end: /app/platform (dashboard), /settings (the registry with reason and history), /jobs (table with "Run now" and a confirm step), /diagnostics (health, queues, identity integrity with its repair, permission explain), /accounts (platform and rank 10 accounts, James's email change), /catalog (permissions, role ranks, menu registry, read-only first).
   - A "Platform" menu group, only with PLATFORM_DASHBOARD_VIEW.
   - The platform owner's home is /app/platform.
   - Every /app/platform route answers 404 (not 403) to anyone else, so its existence isn't shown.
3. Playwright, real back end: the platform owner sees all six pages; a rank 10 ZZ_E2E user gets 404 on each and has no Platform menu.
REQUIRED EVIDENCE:
  DASHBOARD: health = <each check and result>; jobs listed = 11; integrity checks = <list>
  RUN NOW: <job> run with reason → audited = yes
  PERMISSION EXPLAIN: <user> / <permission> → <answer>
  RANK 10: /app/platform/* → 404 on 6 of 6; Platform menu absent = yes
  SCREENS: the six pages at 1440 and 390 px, light and dark for the dashboard
  AXE: 0 serious, 0 critical · LINT: 0 errors
  ROUTE CHANGES: <list> (baseline updated)
  COMMIT: <hash(es)>
  POST-PURGE REPORT: No test data found
````

## SA4. The Super administrator dashboard

````
TASK SA4. RULES apply, plus the same FRONTEND RULES as SA3. Read spec part 3.2 and the SA2 report.
1. GET /admin/dashboard (for holders of SECURITY.DASHBOARD.VIEW and USER.VIEW; rank 10 has both): the nine panels of spec 3.2.
   - Every number goes through the SA2 scope function, so the platform is never counted.
   - Each number links to the filtered list behind it.
2. The Super administrator's home shows this dashboard above the usual home content.
3. Playwright, real back end, as a rank 10 ZZ_E2E user with ZZ_E2E data: each panel shows the test data's numbers; no number counts the platform owner or the Platform unit.
REQUIRED EVIDENCE:
  PANELS: one line per panel with its numbers from the test data
  PLATFORM EXCLUDED: headcount without PLT0001 = yes; users without the platform owner = yes; recent admin changes show "Platform support" for platform actions = yes
  LINKS: each panel opens its filtered list = yes
  SCREENS: dashboard at 1440 and 390 px, light and dark
  AXE: 0 serious, 0 critical · LINT: 0 errors
  ROUTE CHANGES: <list> (baseline updated)
  COMMIT: <hash(es)>
  POST-PURGE REPORT: No test data found
````

## SA5. The proofs before UAT

````
TASK SA5. RULES apply. Read the SA0 to SA4 reports (all PASS). One Playwright and API run, real back end, ZZ_E2E users at ranks 10 and 100 (one rank-100 user also holding USER.ROLE.ASSIGN), purged at the end:
- every escalation refusal of SA2 step 7, again;
- as rank 10: every one of the 70 pages of spec part 4 opens or is refused as the table says, and none shows the platform owner, PLT0001, the Platform unit or the /app/platform menu;
- as rank 100 (an HR ZZ_E2E user): no administration pages beyond their permissions;
- S1 to S7 of SA0 again: every route has its right status;
- the intake tests and F-IK1 to F-IK4.
REQUIRED EVIDENCE:
  ESCALATION: <n> of <n> refused as expected
  PAGES AS RANK 10: <n> of 70 as the table says (differences listed)
  PLATFORM INVISIBLE AS RANK 10: yes on every page
  SECURITY FINDINGS: S1 to S7 all as expected = yes
  INTAKE: tests passed; F-IK1..F-IK4 PASS
  COMMIT: <hash>
  POST-PURGE REPORT: No test data found
````

## SA6. Finish the security fixes

````
TASK SA6. RULES apply (including "Evidence means it ran"). SA1 closed the routes that answered without a token, but S7 was not done, leave-setup is still public, and the S1 routes now let any signed-in user (including a vendor user) read salaries and change budgets. Read the SA0 and SA1 reports.
0. Run docs/sql/admin-02-permissions.sql exactly as written. Grids into the report.
1. Permissions, scope and approver checks:
   - fiscal years, budget periods, categories, lines and currency: reading needs BUDGET.VIEW, any change needs BUDGET_MANAGE;
   - salary entry and salary history: reading needs SALARY_VIEW, any change SALARY_MANAGE, and the employee must be inside the caller's scope (the same scope check employee data uses);
   - leave types and leave setup (LeaveSetupMastersController): no @Public(); reading for signed-in internal users; any change LEAVE_SETUP_MANAGE;
   - leave requests: a person reads and acts on their own; deciding needs the caller to be the request's current approver (or hold the approvals override); reading others' requests needs them to be in the caller's scope or team;
   - attendance, work reports and the outsourced team (S7): the caller sees and acts only on people they manage or have in scope; the manager's decisions need the caller to be the manager on that date;
   - the requisition budget routes: put the RequirePermissions the request flow uses for the same step (or the request's own access check) on each.
2. Vendor tokens: a vendor-portal user's token gets 403 on every internal route (salary, budget, employees, users, requests, intake HR, platform); only /vendor/* routes accept it. Find where user type is checked; if nowhere, add one guard for internal routes.
3. Live proof, real back end restarted on the new commit, ZZ_E2E users: for each route above, one call per case (no token 401; vendor token 403; internal user without the permission 403; with the permission but out of scope 403; with the permission and in scope 200). Then the intake tests and F-IK1 to F-IK4.
REQUIRED EVIDENCE:
  SQL: admin-02-permissions.sql grids (4 permissions, 13 grants)
  ROUTES: one line per route: <method path> → no token <code>, vendor <code>, no permission <code>, out of scope <code>, allowed <code>
  LEAVE DECIDE: by the current approver 200; by another signed-in user 403
  LEAVE SETUP: without token 401; change without LEAVE_SETUP_MANAGE 403
  VENDOR TOKEN ON INTERNAL ROUTES: <n> of <n> → 403
  INTAKE: tests passed; F-IK1..F-IK4 PASS
  ROUTE CHANGES: <list> (baseline updated)
  PRE-PUSH: pnpm run verify:structure passes = yes
  COMMIT: <hash(es)>
  POST-PURGE REPORT: No test data found
````

## SA7. Finish the hierarchy in the back end

````
TASK SA7. RULES apply. SA2 left most role-code checks in place (SA0 found 40+ sites) and proved its rules with mocked unit tests only. SYSTEM_ADMIN is now retired, so any code that still checks for it is broken for everyone.
1. Replace every role-code comparison SA0 listed (and any you find) with a permission check, a rank check (spec 2.2) or holds_all_permissions. List each site: file:line, what it checked, what it checks now. Search again at the end for 'SUPER_ADMIN', 'SYSTEM_ADMIN', 'ADMIN', 'PLATFORM_OWNER', isSuperAdmin and '*' outside tests and seeds: none may remain.
2. Read-only, for the author: paste into the report the full current definition of org.fn_VisibleOrgUnits (from the database: OBJECT_DEFINITION) and of every other SQL function, view or procedure that reads tbl_User_Roles.org_unit_id or tbl_Org_Unit for scope (name and definition). The author writes admin-03-scope.sql from it, to leave platform units out of every scope for anyone below rank 0, including users with a NULL org_unit_id.
3. Live tests on the restarted back end with real ZZ_E2E users and tokens, no mocks:
   - escalation refused: rank 10 assigns PLATFORM_OWNER or SUPER_ADMIN; rank 10 edits the platform owner; rank 10 edits another rank 10; a rank-100 user holding USER.ROLE.ASSIGN gives SUPER_ADMIN; anyone changes their own roles; the last super admin is disabled;
   - James's own email-change call is 403 and the platform owner's is 200 (then put it back);
   - James's invitation is delivered to the dev mail sink (set it up if it isn't: E2E_MAIL_SINK_PATH or the mail catcher the project uses), and its link opens /choose-password (don't set a password);
   - a user with SECURITY.ADMIN but not PLATFORM_JOBS_RUN gets 403 on each /internal/jobs/* route.
4. Who holds SUPER_ADMIN: SA2 shows 2 active holders. List them by display name. If the second is not a test persona the author knows about, say so and don't change it.
REQUIRED EVIDENCE:
  ROLE CHECKS REPLACED: <n> (listed file:line → new check)
  ROLE CHECKS LEFT: 0 (search output pasted)
  SCOPE DEFINITIONS: org.fn_VisibleOrgUnits pasted = yes; others: <names>
  ESCALATION LIVE: one line per case with status and sentence
  JAMES EMAIL: by James 403, by platform owner 200, restored = yes
  JAMES INVITATION: in the mail sink = yes; link opens /choose-password = yes
  JOBS: SECURITY.ADMIN only → 403 on <n> of <n> job routes
  SUPER_ADMIN HOLDERS: <display names>
  INTAKE: tests passed; F-IK1..F-IK4 PASS
  PRE-PUSH: pnpm run verify:structure passes = yes
  COMMIT: <hash(es)>
  POST-PURGE REPORT: No test data found
````

## SA8. The browser proofs (after admin-03)

````
TASK SA8. RULES apply. If docs/sql/admin-03-scope.sql doesn't exist, write the report with FAIL "Waiting for admin-03-scope.sql from the author" and stop.
0. Run docs/sql/admin-03-scope.sql exactly as written. Grids into the report.
1. Restart both dev servers on the latest commits. Then do, for real, everything SA3, SA4 and SA5 list under REQUIRED EVIDENCE: the six platform pages and the Super administrator dashboard at 1440 and 390 px (light and dark for the dashboards), axe on each, the 404 checks as rank 10, and the 70-page crawl as rank 10 and as an HR rank-100 user.
2. Visibility after admin-03: a ZZ_E2E user with a NULL org_unit_id role (global scope) doesn't see the Platform unit, the platform owner or PLT0001 anywhere (org tree, employee list and counts, users, pickers, exports, audit).
REQUIRED EVIDENCE:
  SQL: admin-03-scope.sql grids
  PLATFORM PAGES: the platform dashboard first on /app and the 5 platform pages open for the platform owner (screenshot paths); rank 10 → 404 on all 6 /app/platform routes; Platform menu absent = yes
  SUPER ADMIN DASHBOARD: on /app, first, 9 panels with their numbers (screenshot paths, light and dark)
  PAGES AS RANK 10: <n> of 70 as the table says (differences listed)
  PAGES AS HR RANK 100: <n> of 70 as expected (differences listed)
  GLOBAL-SCOPE USER: Platform unit, platform owner, PLT0001 seen = 0 places
  AXE: 0 serious, 0 critical on every page above
  INTAKE: F-IK1..F-IK4 PASS
  COMMIT: <hash(es)>
  POST-PURGE REPORT: No test data found
````