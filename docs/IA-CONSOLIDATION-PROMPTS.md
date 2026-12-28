# Pages by module and action: prompts (16 Dec 2026)

Spec: `IA-CONSOLIDATION-16-DEC.md`. Copy it and this file into `docs/` of both `oms-prod-dev` and `oms-backend`.

| # | Who | Checkout | Needs | What |
| :--- | :--- | :--- | :--- | :--- |
| IA0 🛑 | Codex | `oms-prod-dev` (reads `../oms-backend`) | RU3 committed | Read-only audit of all 116 routes. **Done 16 Dec**; findings in spec section 0a |
| IB1 | Antigravity | `oms-backend` | IA0 | Home "needs you" endpoint, lookup resolver, menu registry entries |
| IA1 | Codex | `oms-prod-dev` | IA0 (in parallel with IB1) | One redirect map, the development-only kit, org links fixed |
| IA2 | Codex | `oms-prod-dev` | IA1, IB1 | Home and My space |
| IA3 | Codex | `oms-prod-dev` | IA2 | The request page as the hub |
| IA4 | Codex | `oms-prod-dev` | IA3 | One Approvals inbox |
| IA5 | Codex | `oms-prod-dev` | IA4 | Modules with tabs: Budget, Vendors, Selection, Sourcing, Onboarding, Employees |
| IA6 | Codex | `oms-prod-dev` | IA5 | Settings home and Administration |
| IA7 🛑 | Codex | `oms-prod-dev` | IA6, the tree test | The menu, the link crawl, proof. **Done 18 Dec** (`e9ff0cf`), live checks partial |
| IA8 🛑 | Codex | `oms-prod-dev` (reads `../oms-backend` and the database) | IA7 | Read-only: My space, persona logins, the D11 list |
| IA8 | | | | **Done 18 Dec**: two code bugs and a missing grant behind My space; persona users don't exist; D11 list |
| SQL | You | DIEZ-BUILD-DB | IA8 | `ia-01-self-service-permissions.sql`: the four SELF_* permissions, granted to EMPLOYEE |
| IB2 | Antigravity | `oms-backend` | the SQL | The employee link in sign-in, refresh and /auth/me/context |
| IA9 🛑 | Codex | `oms-prod-dev` | IB2, `IA8-approved.md` | D11 (approved rows only) and D12; the auth context in the front end; persona logins; the full crawl |

Every Codex prompt starts with the FRONTEND RULES and FAST UI TESTS blocks of `docs/VENDOR-PORTAL-PROMPTS.md`; IB1 starts with BACKEND RULES and FAST TESTS of `docs/REQUISITION-FLOW-REVISION-4-PROMPTS.md`. Then the IA block:

````
[IA]
- Source: docs/IA-CONSOLIDATION-16-DEC.md. Section 6 is the page-by-page decision; section 3 the routing rules; section 0a and D6 to D10 (section 8) are the corrections from docs/reports/IA0-report.md.
- "Hidden until real" rows: delete the page file and its menu entry, add no redirect (the path returns 404 until its module comes back). "Remove" rows: delete the page file and add a 307 to the target in section 6.
- Every tab or section keeps the gate of the page it came from (IA0 risks: Budget setup, Security settings, evidence).
- Move, don't rebuild: a merged page keeps its components and API calls; only its place changes. No new visual design.
- Old URLs never break: every route that goes gets an entry in the one redirect map (IA1), and a test proves it.
- A module that isn't built is hidden (no menu entry, no route). Never show demo or fixture data.
- Permissions don't change: a tab or section shows only to the people who could open the old page.
- No passwords, tokens or personal data in code, screenshots, reports or commits.
````

---

## IA0. Audit (read-only) 🛑

````
[FRONTEND RULES]
[FAST UI TESTS]
[IA]

TASK IA0: READ-ONLY AUDIT for docs/IA-CONSOLIDATION-16-DEC.md. Change nothing. Read ../oms-backend where asked.
1. For each of the 116 routes in spec section 6: file; data source (named API routes, or "fixture/demo" with the file, or "static", or "placeholder"); permission or guard; how it is reached (menu item code or config entry, and which pages link to it, from a grep of hrefs and router.push); shared components it uses. One table.
2. Pages on demo data: list them with the evidence. Expected candidates: /app/candidates*, /app/workforce, /app/work-management*.
   /app/user-dashboard becomes Home (spec 5.1): for each of its switcher views (Outsource team, Requestor, Section head, Department head, HR, and the unavailable VP): which roles open it, which widgets, which API each widget reads, real or demo, and which widgets list pending tasks (they give way to Needs you). How the switcher picks the default view today. /app/dashboard is dropped; list only what links to it.
3. Menu: where the sidebar comes from (front-end config, or the back-end registry masters.tbl_Menu_Item via GET /auth/me/context). Every item: code, label, route, permission, group. Is /app/me built? Are /app/interviews, /app/screening, /app/onboarding/[id] built?
4. Approvals: does the hub show leave tasks already? Is attendance on the approval engine, or only on its own list (route)?
5. After RU3: the department vendors screen (/app/settings/department-vendors: component, permission check, whether a department head reaches it from the menu); the three sourcing redirect pages and how each looks up the request (to move into /app/go); what still links to /app/selection/candidates/[candidateId]/evidence (Search CVs results?).
6. For each merge in section 6: can the old page's content mount inside the new host as it is (component name, props, data hook), or does it own its page layout? Mark "moves as is" or "needs a wrapper".
7. Redirects: every redirect today (page files, next.config, middleware), with its target; mark the broken ones (the org type=2/3/4 links).
8. Counts for Home: for each "needs you" kind in spec 5.1, is there an endpoint that gives the count today (route), or not.
OUTPUT docs/reports/IA0-report.md: one section per item, then "Spec changes I suggest", "Risks". Commit only the report. STOP.
````
🛑 Send me the report. I adjust section 6 from it before IA1.

---

## IB1. Back end: Home counts, the lookup resolver, menu entries

````
[BACKEND RULES]
[FAST TESTS]
[IA]

TASK IB1: spec 5.1, R8 and section 4. Needs IA0 (read docs/reports/IA0-report.md). Never change the schema except through a SQL file the author writes; if the menu registry needs rows, it syncs from menu.registry.ts as designed.
1. GET /home/needs-you: contributors for the kinds spec 5.1 lists "from the start" (IA0 section 8 names the source of each): approvals waiting (GET /approval/instances/summary counts.mine, the hub's number), attendance corrections assigned, own requests sent back (tabs.requireAction of scope=mine, named "sent back"), vendor documents waiting (reviewers only), and for an outsourced employee today's work report not written (a working day, no approved leave, no report) plus open questions on earlier reports. Work reports to decide: add a count method to the outsourced-team service only if it can count pending decisions in one query; otherwise leave it out and say so. Reuse the module services, never copy their queries. Answer { items: [ { key, count, text, actionText, href, urgency } ], failed: [ key ] }. A contributor that throws goes to failed and does not fail the call. Only kinds the caller may see. Same request-scope rules as each module (revision 10 A11).
2. GET /navigation/resolve?kind=case|candidate|interview|onboarding&id= → { href } built from the record's request (and line), with the request-view check of revision 10 A11. Not visible or not found → 404, the same for both.
3. Menu registry (D9): the sidebar doesn't read it, so change only menu.registry.ts: ESS_HOME and ESS_PROFILE point at /app/me; ESS_DOCUMENTS and ESS_TEAM are switched off until their pages exist; ESS_LEAVE points at /app/me/leave; ESS_SECURITY at /app/me/security. The sync marks items inactive, never deletes. The internal menu itself is front-end (IA7).
4. Tests: needs-you for a section head, an HR user and an employee (rolled-back transaction), including one failing contributor; resolve for an allowed and a not-allowed user (404); menu for each persona of spec 1.1.
tsc --noEmit: no new errors. Commit "home: IB1 needs-you, resolver, menu". Report docs/reports/IB1-report.md.
````

---

## IA1. One redirect map, development-only kit, org links

````
[FRONTEND RULES]
[FAST UI TESTS]
[IA]

TASK IA1: spec R8, section 6 (every Redirect, Merge and Remove row). Needs IA0.
1. One redirect table (next.config redirects; a small middleware rule only where the target depends on the query): every REDIRECT row and the lookup rows now; each MERGE and REMOVE row is added in the task that removes its page. Spec D10: 308 for merged pages, 307 for removed demo pages, nothing for hidden-until-real rows. Keep the state today's redirects carry (IA0 section 7): ?draft= on requests/mine/new, ?edit= and the field on employees/[id]/edit, the line on sourcing cases, the process tab. Fix the gaps: /app/approvals/[id] → /app/approvals?task=[id]; /app/hr-review/[requestId]/send-back → /app/requests/[requestId]; login success (LoginForm) and proxy.ts send internal users to /app, not /app/user-dashboard.
2. Delete the 16 redirect page files once the map serves them.
3. /app/go/[kind]/[id]: a small page that calls GET /navigation/resolve and replaces the URL; 404 page on 404. Map the three sourcing redirect pages from RU3 and /app/selection/candidates/[candidateId]/evidence to it, then delete those page files. Search CVs results link to the request-scoped evidence page (through /app/go/candidate when the result has no request id).
4. The org shortcuts and global-search.tsx filter by type code (BU_SECTOR, DEPARTMENT, SECTION); the organization page accepts codes in ?type= (OrgGroupedView.tsx already maps codes to ids).
5. /resource-requests/kit moves to /dev/kit and is not served in a production build.
6. Test: a table-driven test requests every old URL and checks the final URL (and 404 for removed placeholders).
Commit "ia: IA1 one redirect map". Report docs/reports/IA1-report.md.
````

---

## IA2. Home and My space

````
[FRONTEND RULES]
[FAST UI TESTS]
[IA]

TASK IA2: spec 5.1 and the Home and My space rows of section 6. Needs IA1 and IB1.
1. /app as spec 5.1: Needs you (cards from GET /home/needs-you, each with its own failed state), then UserDashboardPage with its switcher and all five views moved as they are (D6: the four sample views keep their data until the team wires them; don't change their insides). Add only the role test: the switcher lists the views the person's roles allow and opens on the highest; no switcher with one view; VP hidden. Shortcuts: "New request" for requesters and their 3 latest requests. Delete /app/dashboard (page, widgets, fixtures) and /app/user-dashboard; map entries to /app.
2. /app/me with tabs as routes, opening on Profile (EmployeeDetailShell in self mode, as my-profile does): Leave (LeaveWorkspace, plus "My requests": the employee half of LeaveApprovalsWorkspace), Attendance (AttendanceWorkspace), Work reports (WorkManagementWorkspace, with WorkEntryEditor as a panel ?date=; keep the inquiry replies), Security (the profile page's tabs). IA0 section 6 says each needs a wrapper: remove each page's own heading and page bar inside the tab. Tabs show only what the person can use (Work reports: outsourced only). No Documents tab: /app/my-docs is deleted (browser-only data) with a 307 to /app/me.
3. Tests: Home for a section head, HR and an outsourced employee (each sees only their role's views, the highest first); one failed card; My space tabs at 390 px; the work report panel opens from ?date= and a question can be answered there.
Commit "ia: IA2 home and my space". Report docs/reports/IA2-report.md.
````

---

## IA3. The request page as the hub

````
[FRONTEND RULES]
[FAST UI TESTS]
[IA]

TASK IA3: spec 5.2 and the Requests and Candidates rows of section 6. Needs IA2 (and RU3).
1. Header with the one next action for the viewer (from the existing next-action logic of the list). Sections in order, each shown only when its stage is reached and its data is real (spec 5.2): Overview, Approvals, Vendors and CVs (RU3), Activity; Candidates, Award and Documents only when built. A section menu (anchors) at the top; at 390 px it is a select.
2. Remove the legacy demo-store paths from the request page (IA0 section 2, row 31). Delete the demo pages documents, amendments/[amendmentId] and clarifications/[clarificationId] (307 to /app/requests/[id]) and every link to them.
3. Delete /app/candidates (307 to /app/requests?view=mine), interviews/plan/[requestId] and evaluate/[requestId]/[candidateRef] (307 to /app/requests/[requestId]#candidates), and their demo clients. Check that a requester can open the evidence of a CV on their own request: if the page gate (SELECTION_VERIFY or SELECTION_DESIGN_MANAGE) refuses them while the API allows it (revision 10 R10-6), report it before changing the gate.
4. Requests list: views All, Mine, Needs my action (Mine replaces /requests/mine). Remove /requests/mine/new and, with Q1 yes, /requests/start; "How the 7 routes work" becomes a side panel (the routes page's content) opened from the wizard's step 1 and the list.
5. Tests: the request page for the requester and an approver (different next actions); each anchor; the amendment panel; old URLs land on the right section.
Commit "ia: IA3 request page as the hub". Report docs/reports/IA3-report.md.
````

---

## IA4. One Approvals inbox

````
[FRONTEND RULES]
[FAST UI TESTS]
[IA]

TASK IA4: the Approvals rows of section 6, and Q4. Needs IA3.
1. /app/approvals with a type filter (All, Requests, Leave, Attendance) and ?task=id opening that task's decision panel (Candidate picks and Amendments join when real). Leave tasks come from the engine as today (IA0 section 4); fix subjectTypeRegistry so a LEAVE_REQUEST opens its decision panel (?task=) instead of /app/leave/:id, which has no page. Attendance: AttendanceManagerInbox's rows (GET /attendance/corrections/assigned) under the Attendance filter, with its own decision call and assignment check; never fetch the same leave twice.
2. Remove /app/leave/approvals (its employee half went to My space › Leave in IA2) and /app/attendance/approvals; 308 entries to the filters.
3. Tests: a manager sees and decides a leave task and an attendance request from the one inbox; ?task= opens the panel; the old URLs land on the filter.
Commit "ia: IA4 one approvals inbox". Report docs/reports/IA4-report.md.
````

---

## IA5. Modules with tabs

````
[FRONTEND RULES]
[FAST UI TESTS]
[IA]

TASK IA5: the Budget, Vendors, Selection, Sourcing and Workforce rows of section 6, and Q3. Needs IA4.
1. Budget (D7): delete /app/budget and its three sibling pages with their menu entries (sample data); no redirect. Budget setup moves in IA6.
2. Vendors (D8): /app/vendors becomes the module page with two tabs, Documents to review (VendorDocumentsReviewPage, VENDOR_DOCUMENT_REVIEW) and Department groups (GroupEditor from /app/settings/department-vendors, visible when the groups read succeeds, as the sidebar decides today). Delete the directory pages (/app/vendors list content, /new, /[vendorId]) and the browser-only vendor-ui-store; no redirect for /new and /[vendorId]. The document check page moves to /app/vendors/documents/[documentId] (moves as is; update its return link).
3. Selection: /app/selection with tabs Search CVs and Fairness (and Screening when built), each tab only for its permission.
4. Sourcing: the overview moves from /app/sourcing/overview to /app/sourcing (map entry for the old path; /app/procurement now goes to /app/sourcing).
5. Workforce: delete /app/workforce (307 to /app/employees), /app/workforce/onboarding and /app/onboarding (no redirect; onboarding comes back with its screens), and their demo clients.
6. Tests: each tab's permission (a user without it doesn't see the tab and the ?tab= URL falls back to the first allowed tab); old URLs.
Commit "ia: IA5 modules with tabs". Report docs/reports/IA5-report.md.
````

---

## IA6. Settings home and Administration

````
[FRONTEND RULES]
[FAST UI TESTS]
[IA]

TASK IA6: the Settings and Administration rows of section 6. Needs IA5.
1. /app/settings: a home of cards grouped as Requests and approvals, Hiring and KSCR, People and leave, Vendors and documents, Budget. Each card shows only with its permission and opens its page.
2. Moves: budget/master → /app/settings/budget (keep useIsSuperAdmin's real check, drop its demo persona fallback); leave/setup → /app/settings/leave; job-profiles → tab of job-families (Job families, Job profiles, Certifications); vendor-documents → tab of document-types (Employee, Company, Person); approvals canvas → ?view=canvas on the process page.
3. Administration: organization at /app/administration/organization; grades at /app/administration/grades with tabs Grades and Reference data (sg-masters), create at /grades/new; Users with a type filter (Internal, Vendor) and the bulk action "Give portal access" (the portal-access page's content as a panel); Security with tabs Activity, Settings (keeps SECURITY.ADMIN or wildcard and the server session check), Identity health. Remove users/import, roles and administration/settings placeholders, and reports.
4. Tests: the settings home for an administrator and for HR (different cards); each moved page by its old URL.
Commit "ia: IA6 settings and administration". Report docs/reports/IA6-report.md.
````

---

## IA7. The menu, the link crawl and the proof 🛑

````
[FRONTEND RULES]
[FAST UI TESTS]
[IA]

TASK IA7: spec section 4 and R9. Needs IA6, IB1 and the tree test results (labels in docs/reports/tree-test.md if given).
1. The menu exactly as section 4 (from the registry if IB1 used it, otherwise the navigation config), with the tree test's label changes.
2. Link crawl: start from Home as each persona of spec 1.1 (one login per persona, from env), follow every internal link and menu entry; every page answers 200 or an intended redirect, none is an orphan (R9), no link points to a removed route, and every "Hidden until real" path answers 404. Then grep for imports of the deleted demo clients and fixture files (demo-data, USE_FIXTURES, *.fixtures.ts used only by deleted pages): none left in served code. Paste the table.
3. For every page touched in IA2 to IA6: one H1, tabs as a real tablist with arrow keys, axe with no serious or critical issues, 390 px with no sideways scroll. Screenshots of each persona's menu and Home at 390 and 1440 px.
4. Count the routes and menu entries per persona, before and after (spec section 0).
Commit "ia: IA7 menu and proof". Write docs/reports/IA-series-summary.md.
````
🛑 Send me the summary.

---

## IA8. Why My space doesn't show, why persona logins fail, and the permission list (read-only) 🛑

````
[FRONTEND RULES]
[FAST UI TESTS]
[IA]

TASK IA8: READ-ONLY. Change nothing. Read ../oms-backend and query DIEZ-BUILD-DB (print DB_NAME() first). Counts and codes only: no names, emails or passwords.
1. My space: no user sees it in the menu (reported 18 Dec). Find the exact rule that shows the entry (file, line) and every input it reads: the employee link field in the auth context (name and where it is filled from: auth.tbl_Users.linked_employee_id?), any permission (SELF_PROFILE_VIEW?), any role. Then, with real data: how many active internal users have a linked employee; which roles hold each permission the rule needs, and how many users that covers; for three users who should see it (one outsourced employee, one section head, one HR user, by user id only), what each input evaluates to. Say which input is false and why. Also: does /app/me itself open for those users, or is only the menu entry missing?
2. Persona logins (IA7: 401 for six personas, two usernames unavailable): which persona usernames the test suites use (env names only), whether each account exists, is active, is locked, has a local credential, and whether E2E_PERSONA_PASSWORD matches the credential (try one login each; report 200 or the error code). Propose how each persona gets a working login without demo data (for example self-cleaning ZZ_E2E users the crawl creates and removes).
3. D11 list: for every internal menu entry, tab and page gate, the rule today (roles and permissions) and the permission its API checks. Then, per role in masters.tbl_Roles, which entries would appear or disappear if every rule became that permission only (one spelling each; list the spelling pairs found). Mark each change "appears" or "disappears", with the number of users with that role.
4. D12: where the dashboard switcher would read the person's roles, and which role codes map to each view.
OUTPUT docs/reports/IA8-report.md: one section per item, then "Fixes I propose" (with file and line), "Risks". Commit only the report. STOP.
````
🛑 Send me the report. You approve the D11 list (item 3) before IA9.

---

## IA9. Permissions only, the auth context, Home, and the full crawl 🛑

````
[FRONTEND RULES]
[FAST UI TESTS]
[IA]

TASK IA9: spec D11a, D12, D13; fixes 2 to 4 of docs/reports/IA8-report.md; docs/reports/IA8-approved.md. Needs IB2 committed and ia-01-self-service-permissions.sql run.
1. Auth context: AuthContext.tsx:123-144, 244-261 takes the employee (key, code, audience), roles and effective permissions from /auth/me/context (IB2), never from a cached profile. InternalSidebar.tsx:74, global-search.tsx:91 and MySpace.tsx:13 all read that one result. My space shows for a linked employee with SELF_PROFILE_VIEW (IA8-approved).
2. D11a: apply exactly the "Converted now" rows of IA8-approved.md at internal-nav.ts:312-932 and 1098-1142, settings/page.tsx:12-33 and the tab and page gates. Leave the "Held" rows as they are. No role names left in the converted rules; server checks unchanged.
3. D12: UserDashboardPage.tsx:26-47 maps roles to views as IA8 section 4 (Department head HEAD_OF_DEPARTMENT, DEPARTMENT_HEAD, HOD; Section head SECTION_HEAD; HR HR, HR_SPECIALIST, HR_REVIEWER, HR_MANAGER; Requestor REQUESTOR, DEPARTMENT_REQUESTOR, REQUESTER; Outsource team: audience OUTSOURCED) and opens on the highest in that order. One view: no switcher.
4. D13 Home: remove the Needs you query and cards (HomeActions.tsx:31-69) and their client code; one Home heading; New request and recent requests where permitted; with no dashboard view, a card per module in the person's menu. Leave the back-end endpoint alone.
5. Persona logins (IA8 section 2): disposable ZZ_E2E users created through the real APIs in ia-proof.setup.ts, one per persona of spec 1.1 (section and department heads through head assignments on ZZ_E2E units; HR, Procurement and Finance with their roles; panel with PANEL_INTERVIEWER; outsourced with EMPLOYEE and a current outsourced assignment; vendor with VENDOR and its own ZZ_E2E vendor). Credentials from env, never printed. Check each one's /auth/me/context after login. Remove everything the run created, in reverse order, even on failure. Never use the admin login for a persona.
6. Proof for every persona: Home and menu screenshots at 390 and 1440 px; the menu matches the "Expected changes" table of IA8-approved.md; My space opens for the linked employees; the full link crawl (60 s cap a page; SLOW goes on); every hidden route 404; H1, tabs, axe (no serious or critical), no sideways scroll at 390 px. Menu entry counts per persona.
Commit "ia: IA9 permissions, home and proof". Update docs/reports/IA-series-summary.md.
````
🛑 Send me the summary.

---

## IB2. Back end: the employee link in sign-in, refresh and /auth/me/context

````
[BACKEND RULES]
[FAST TESTS]
[IA]

TASK IB2: fixes 1 of docs/reports/IA8-report.md. Needs ia-01-self-service-permissions.sql run. Print DB_NAME() first. Never change the schema.
1. One contract, everywhere: employeeId is the employee's key (employee.tbl_Employee primary key, through auth.tbl_Users.linked_employee_id), employeeCode is the code. Never put the code in employeeId.
   - auth-me-context.repository.ts:35,47: join the employee on e.<key> = u.linked_employee_id (u.employee_id was dropped on 16 Nov, so the query fails with error 207 today). Keep the active, not archived, not deleted conditions.
   - auth-core.repository.ts:63-74 (login), 148-166 and 208 (session), and auth-core.service.ts:333, 381, 558, 587-603: login, refresh and session rebuild all return the same employeeId, employeeCode and audience (INTERNAL or OUTSOURCED, from the current assignment), so a reload keeps them.
   - Grep for any other reader of employee_id on auth.tbl_Users or of employeeId expecting a code; list and fix them.
2. /auth/me/context answers the role union (active roles) and the effective permissions, as auth-me-context.service.ts:72-82 resolves them. Check and report whether data scope already adds up across a person's roles (auth-core.repository.ts:155 projects only the user's own unit): which services use that projection for scope, and which use user-scopes. Change nothing in scope; report it.
3. Tests (real database, rolled-back transaction, ZZ_E2E users): a linked outsourced employee signs in, refreshes and reloads: employeeId (the key), employeeCode and audience are the same each time; /auth/me/context answers 200 with the employee, roles and SELF_PROFILE_VIEW; an unlinked user gets employee null, not an error; a user with EMPLOYEE and SECTION_HEAD gets both roles and the union of their permissions.
tsc --noEmit: no new errors in changed files. Commit "auth: IB2 employee link and me context". Report docs/reports/IB2-report.md.
````