# Pages by module and action: prompts (16 Dec 2026)

Spec: `IA-CONSOLIDATION-16-DEC.md`. Copy it and this file into `docs/` of both `oms-prod-dev` and `oms-backend`.

| # | Who | Checkout | Needs | What |
| :--- | :--- | :--- | :--- | :--- |
| IA0 🛑 | Codex | `oms-prod-dev` (reads `../oms-backend`) | RU3 committed (done 16 Dec) | Read-only audit of all 116 routes |
| IB1 | Antigravity | `oms-backend` | IA0 | Home "needs you" endpoint, lookup resolver, menu registry entries |
| IA1 | Codex | `oms-prod-dev` | IA0 (in parallel with IB1) | One redirect map, the development-only kit, org links fixed |
| IA2 | Codex | `oms-prod-dev` | IA1, IB1 | Home and My space |
| IA3 | Codex | `oms-prod-dev` | IA2 | The request page as the hub |
| IA4 | Codex | `oms-prod-dev` | IA3 | One Approvals inbox |
| IA5 | Codex | `oms-prod-dev` | IA4 | Modules with tabs: Budget, Vendors, Selection, Sourcing, Onboarding, Employees |
| IA6 | Codex | `oms-prod-dev` | IA5 | Settings home and Administration |
| IA7 🛑 | Codex | `oms-prod-dev` | IA6, the tree test | The menu, the link crawl, proof |

Every Codex prompt starts with the FRONTEND RULES and FAST UI TESTS blocks of `docs/VENDOR-PORTAL-PROMPTS.md`; IB1 starts with BACKEND RULES and FAST TESTS of `docs/REQUISITION-FLOW-REVISION-4-PROMPTS.md`. Then the IA block:

````
[IA]
- Source: docs/IA-CONSOLIDATION-16-DEC.md. Section 6 is the page-by-page decision; section 3 the routing rules.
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
1. GET /home/needs-you: one contributor per kind in spec 5.1 that IA0 found a count for (reuse the module services, never copy their queries). Answer { items: [ { key, count, text, actionText, href, urgency } ], failed: [ key ] }. A contributor that throws goes to failed and does not fail the call. Only kinds the caller may see. Same request-scope rules as each module (revision 10 A11).
2. GET /navigation/resolve?kind=case|candidate|interview|onboarding&id= → { href } built from the record's request (and line), with the request-view check of revision 10 A11. Not visible or not found → 404, the same for both.
3. Menu registry (if IA0 found it): entries and groups of spec section 4; routes of merged pages removed from the registry and their items marked inactive by the sync (never deleted); parity for permissions (who saw the old page sees the new entry or tab). If the menu is front-end only, skip and say so.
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
1. One redirect map (next.config redirects, or middleware if IA0 says query targets need it): every REDIRECT row, and every MERGE and REMOVE row whose page goes in later tasks (add each entry in the task that removes the page; this task adds the REDIRECT rows and the lookup rows). Permanent (308) for paths that will never come back; temporary (307) for placeholders that will.
2. Delete the 16 redirect page files once the map serves them.
3. /app/go/[kind]/[id]: a small page that calls GET /navigation/resolve and replaces the URL; 404 page on 404. Map the three sourcing redirect pages from RU3 and /app/selection/candidates/[candidateId]/evidence to it, then delete those page files. Search CVs results link to the request-scoped evidence page (through /app/go/candidate when the result has no request id).
4. The org shortcuts filter by type code (BU_SECTOR, DEPARTMENT, SECTION), and the organization page accepts type codes in ?type=.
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
1. /app: Needs you (cards from GET /home/needs-you, each with its own failed state), then the user-dashboard switcher moved as it is (spec 5.1: only the views the person's roles allow, opening on the highest; no switcher with one view; VP hidden; the pending-task widgets IA0 named give way to Needs you; widgets IA0 found on demo data are left out). "New request" in its header for requesters. Delete /app/dashboard and its widgets (decided 16 Dec) and /app/user-dashboard; add their map entries to /app.
2. /app/me with tabs as routes (no dashboard of its own; Home has it): Profile (from my-profile), Documents (my-docs), Leave (leave, plus "My requests" from leave/approvals' employee half), Attendance, Work reports (work-management and its add form as a panel ?date=), Security (profile). Tabs show only what the person can use (Work reports: outsourced only). Move the pages' components; remove the old routes; add map entries.
3. Pages IA0 found on demo data in this group are removed, not moved.
4. Tests: Home for a section head, HR and an employee; one failed card; My space tabs at 390 px; the work report panel opens from ?date=.
Commit "ia: IA2 home and my space". Report docs/reports/IA2-report.md.
````

---

## IA3. The request page as the hub

````
[FRONTEND RULES]
[FAST UI TESTS]
[IA]

TASK IA3: spec 5.2 and the Requests and Candidates rows of section 6. Needs IA2 (and RU3).
1. Header with the one next action for the viewer (from the existing next-action logic of the list). Sections in order, each shown only when its stage is reached: Overview, Approvals, Vendors and CVs (RU3), Candidates, Award and onboarding, Documents (from /documents), Activity. A section menu (anchors) at the top; at 390 px it is a select.
2. Amendment as a panel (?panel=amendment:id) using the existing amendment page's component. The clarification answer and the evidence stay their own pages.
3. Candidates: mount what exists for the request (the KF2 ranked list is in Vendors and CVs; shortlist, booking, recommendation and pick only if built). Pages IA0 found on demo data (/app/candidates*) are removed, with map entries to the request (or /app/go).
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
1. /app/approvals with a type filter (All, Requests, Leave, Attendance, Candidate picks, Amendments) and ?task=id opening that task's decision panel. Leave tasks as the engine already gives them; attendance from its own list if IA0 found it isn't on the engine (same decide actions as today's attendance approvals page).
2. Remove /app/leave/approvals and /app/attendance/approvals; map entries to the filter.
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
1. Budget: one page with tabs Overview, Departments, Transactions (?tab=). Remove the three sibling pages; map entries.
2. Vendors: tabs Vendors, Documents to review (the vendor-documents queue), Department groups (/app/settings/department-vendors, moved as it is; ?tab=groups). A department head who isn't a vendor user sees only Department groups. The document check page moves to /app/vendors/documents/[documentId].
3. Selection: /app/selection with tabs Search CVs and Fairness (and Screening when built), each tab only for its permission.
4. Sourcing: the overview moves from /app/sourcing/overview to /app/sourcing (map entry for the old path; /app/procurement now goes to /app/sourcing).
5. Workforce: /app/onboarding only (remove /app/workforce/onboarding); /app/workforce becomes the Placements tab of Employees if IA0 found real data, otherwise removed.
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
2. Moves: budget/master → /app/settings/budget; leave/setup → /app/settings/leave; job-profiles → tab of job-families (Job families, Job profiles, Certifications); vendor-documents → tab of document-types (Employee, Company, Person); approvals canvas → ?view=canvas on the process page.
3. Administration: organization at /app/administration/organization; grades at /app/administration/grades with tabs Grades and Reference data (sg-masters), create at /grades/new; Users with a type filter (Internal, Vendor) and the bulk action "Give portal access" (the portal-access page's content as a panel); Security with tabs Activity, Settings, Identity health. Remove users/import, roles and administration/settings placeholders, and reports.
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
2. Link crawl: start from Home as each persona of spec 1.1 (one login per persona, from env), follow every internal link and menu entry; every page answers 200 or an intended redirect, none is an orphan (R9), no link points to a removed route. Paste the table.
3. For every page touched in IA2 to IA6: one H1, tabs as a real tablist with arrow keys, axe with no serious or critical issues, 390 px with no sideways scroll. Screenshots of each persona's menu and Home at 390 and 1440 px.
4. Count the routes and menu entries per persona, before and after (spec section 0).
Commit "ia: IA7 menu and proof". Write docs/reports/IA-series-summary.md.
````
🛑 Send me the summary.
