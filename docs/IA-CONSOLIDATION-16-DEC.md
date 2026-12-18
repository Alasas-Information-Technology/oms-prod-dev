# Pages by module and action: the internal app, vendor portal and routing (16 Dec 2026)

**Status:** agreed on 16 Dec 2026 (section 8), then corrected from the read-only audit IA0 the same evening (section 0a). All decisions are settled.

**Inputs:**
- the sitemap export of 16 Dec, 15:43 (116 routes in `oms-prod-dev/app`, after revision 10's UI tasks RU1 to RU3; the first draft used the 15 Dec export of 114 routes);
- the decisions already taken in these specs, which this one applies rather than repeats:
  - `REQUISITION-FLOW-REVISION-10.md`: sourcing folds into the request page; evidence lives under the request;
  - `SELECTION-AND-ONBOARDING-SPEC.md`: interviews, scorecard, recommendation, award and onboarding screens;
  - `EMPLOYEE-SELF-SERVICE-PORTAL.md` and `EMPLOYEE-USER-ORG-INTEGRATION.md`: My space at `/app/me`, the menu registry, the single door for people and logins, retired user pages;
  - `WORK-COMPLETION-REPORT-SPEC.md`: work reports for employees and managers;
  - `VENDOR-PORTAL-REDESIGN.md` and `VENDOR-PORTAL-SPEC.md`: the vendor portal (already action-first);
  - `ORG-CLEANUP-15-DEC.md`: the org types changed, so links that filter by type number are broken.

**Prompts:** `IA-CONSOLIDATION-PROMPTS.md` (IA0 to IA7 in Codex, IB1 in Antigravity).

---

## 0. In short

- **One home** instead of three dashboards: the dashboard for the person's role, from `/app/user-dashboard`, with New request and their recent requests. Four of its five views still show sample data until they are wired (D6). Needs you was taken off Home on 18 Dec (D13). The `/app/dashboard` content is dropped.
- **One record page per thing.** A request page carries everything that happens to that request, from the need to the person joining: approvals, vendors and CVs, candidates, interviews, the pick, award, onboarding and documents. Today these are spread across `requests`, `sourcing`, `selection` and `candidates` pages.
- **One inbox** for every approval (requests, leave, attendance, candidate picks, amendments). Today there are four.
- **One "My space"** for everything about the signed-in person: profile, documents, leave, attendance, work reports, security. Today there are seven pages.
- **Modules with tabs** instead of sibling pages: Vendors (documents to review and department groups), Selection, Security, Grades, Document types. Budget gets its tabs when its screens are connected (D7).
- **Setup goes to Settings** (budget setup, leave setup, job profiles), and **Settings gets a home page** instead of redirecting to approvals.
- **No placeholders and no demo pages** in the menu. A module that isn't built is hidden, never faked.
- **One redirect map.** 16 redirect page files and every merged URL move into one table, so old links and bookmarks keep working. The three links that need a lookup (an old case or candidate id) go through one resolver, `/app/go/[kind]/[id]`, which checks access.

**Numbers:**
- Internal app (`/app`): **93 routes today → 29 kept + 11 new ≈ 40 now.** Ten more come back when their module is real: Budget, the vendor directory, onboarding, interviews, the request document pack, amendments and clarifications.
- The vendor portal keeps 13 routes; its onboarding documents page runs on demo data and waits for Awarded.
- **Menu:** at most **14 entries** for an administrator today. A section head sees about 5: Home, Approvals, My space, Requests, Work reports.

| Keep | 32 |
| Keep, reshaped | 13 |
| Merge into another page (old URL redirects) | 25 |
| Already a redirect (moves into the one map) | 16 |
| Redirect through a lookup (`/app/go`) | 4 |
| Remove (old URL redirects to the nearest real page) | 15 |
| Hidden until real (no page now; comes back with its module) | 10 |
| Development only | 1 |
| **Total** | **116** |


---

## 0a. What the audit found (IA0, 16 Dec), and what it changes

IA0 (`docs/reports/IA0-report.md`, commits `a1d9783` front end, `1318304` back end) read every page's data source. The plan assumed most pages were real; many are not.

| Finding | What changes |
| :--- | :--- |
| **Four of the five dashboard views** (Requestor, Section head, Department head, HR) read fixture files with no API. Only Outsource team is live. The switcher has no role test: every internal user can pick every view | D6: the views move to Home as they are, with their sample data, until they are wired (about 18 Dec, with UI changes). The switcher shows only the views a person's roles allow |
| **All four budget screens** (Control centre, Dashboard, Department budgets, Transactions) are samples. Budget setup (`/budget/master`) is live | D7: Budget is hidden until connected; Budget setup moves to Settings now |
| **The vendor directory** (list, new, record) keeps vendors in a browser-only demo store. Documents to review and Department groups are live | D8: Vendors shows the two live tabs; the directory waits for a real build. That build matters: without it nobody can enter trade licence dates, so no vendor can be picked in step 1 (revision 10 A7) |
| **Demo pages:** onboarding (both routes), the workforce console, the candidate pipeline, interview planning and evaluation, the request document pack, amendments, clarifications, the candidate portal and the vendor onboarding documents | Removed or hidden (Q5); each comes back with its module on real data |
| **My docs** saves only in the browser | Removed; My space › Documents appears when the employee documents module serves a person's own files |
| **Live and moving as planned:** work management, attendance, leave, my profile, account, requests, evidence, search, fairness, sourcing overview, vendor document review, department groups, settings, administration | As in section 6 |
| **The menu** comes from the front end (`INTERNAL_NAV_GROUPS` in `lib/navigation/internal-nav.ts`). The server menu registry exists but the sidebar never reads it, and its My space entries point at pages that don't exist | D9 |
| **Leave already goes through the approval hub**, but the hub links a leave task to `/app/leave/:id`, which has no page. **Attendance corrections** have their own queue and decision route | IA4 fixes the leave link and adds attendance as a filter fed by its own list |
| **Home counts that exist today:** approvals waiting, attendance corrections assigned, own requests sent back, vendor documents waiting. Not yet: new CVs, interviews to score, onboarding, screening, work reports to decide (no exact count), leave answered | Needs you starts with the counts that exist (5.1) |
| **Redirect gaps:** the approvals link drops the task id; HR send-back loses the request; login sends people to `/app/user-dashboard`; the org shortcuts (and global search) use type numbers that no longer exist | IA1 fixes each (D10) |
| **Gates are stricter on some pages than in the menu** (Budget setup, Security settings, evidence) | Every tab keeps its page's own gate; IA7 checks each |

---

## 1. Research: who uses the app and what they come to do

Proto-personas from the specs and the roles in the database. They are assumptions until the tree test in 1.3 checks them.

### 1.1 People and jobs to be done

| Person | Comes to… (job to be done) | How often | Pages they need today | After |
| :--- | :--- | :--- | :--- | :--- |
| **Section head** (requester, line manager) | Raise a request and follow it to a hire; review CVs, interview, pick; decide on their team's work reports and leave | Daily | 12+: start, routes, new, mine, request, sourcing case, evidence, candidates, plan, evaluate, approvals, leave approvals, work reports | Home, Requests (one record page), Interviews, Approvals, Work reports |
| **Department head** | Approve requests and picks; keep their department's vendor group | Daily, short | Approvals, sourcing, settings | Home, Approvals, Vendors (Department groups) |
| **Interview panel member** | Score a candidate after the interview | Occasionally | evaluate page (by request and candidate ref) | Home ("Score Rana Haddad"), Interviews |
| **HR** | Screen CVs, check evidence, approve requests, run onboarding, keep employees | Daily | screening, selection, evidence (two routes), onboarding (two routes), employees, workforce, leave setup, document types (two pages) | Home, Selection, Approvals, Onboarding, Employees, Settings |
| **Procurement** | Watch sourcing across requests, keep vendors and their documents, set department groups, record the award | Daily | sourcing, overview, vendors, vendor documents (two places), settings | Home, Sourcing, Vendors, Requests (award) |
| **Finance** | Allocate missing budget, watch commitments | Weekly, plus approvals | budget (5 pages), approvals | Home, Approvals, Budget |
| **Administrator** | Org chart, users, roles, security, settings | Weekly | 20+ administration and settings pages | Settings home, Administration (4 entries) |
| **Outsourced employee** | Write the day's work report, apply for leave, see documents | Daily, on a phone | work-management, add, leave, attendance, my-docs, my-profile, profile, user-dashboard | My space (one page, tabs) |
| **Vendor coordinator** | Send CVs before the deadline, follow them, onboard winners | Daily, on a phone | Vendor portal (already action-first) | Unchanged |
| **Candidate** | Check what's still needed before joining | Once or twice | `/c/[token]` | Unchanged |

### 1.2 The main journey, and where it lives

| Stage | Who acts | Today | After |
| :--- | :--- | :--- | :--- |
| Need → draft | Section head | `/requests/start` → `/requests/new` | Requests → **New request** (wizard) |
| Approval | Heads, HR, Finance | `/approvals`, `/hr-review` | **Approvals** |
| Vendors invited, CVs arrive | System, vendors | `/sourcing/[caseId]` | Request → **Vendors and CVs** |
| Screening | HR | (planned `/screening`) | **Selection** → Screening |
| Shortlist, interviews, pick | Section head, panel | `/candidates`, `/plan`, `/evaluate`, evidence | Request → **Candidates**; **Interviews** for the panel |
| Pick approved | Department head | Approvals | **Approvals** |
| Award (rate, LPO) | Case owner, Procurement | (planned case tab) | Request → **Award and onboarding** |
| Onboarding | HR, line manager, vendor | `/onboarding`, `/workforce/onboarding` | **Onboarding** (and a link from the request) |
| Working, monthly | Employee, manager | `/work-management`, `/work-reports` | **My space** → Work reports; **Work reports** |

### 1.3 Checking it with people (lean)

**Method:** a tree test on the new menu, before IA7 changes the menu labels. Use an online tree-testing tool or a clickable menu.
- **Who:** about 20 people. 4 each of section heads, HR, Procurement and Finance, plus 4 outsourced employees on a phone.
- **When:** while IA1 and IA2 run. Labels are cheap to change before IA7.
- **Measure:** task success (target 80% or more), first click, and time.
- **Follow-up:** a 20-minute interview with 3 of them, to hear why they missed.

| # | Task (as read to them) | Right answer |
| :--- | :--- | :--- |
| 1 | You need two site engineers for three months. Start that. | Requests → New request |
| 2 | Which vendors answered your request REQ-2026-0142? | Requests → the request → Vendors and CVs |
| 3 | A request is waiting for your approval. Find it. | Approvals |
| 4 | Your manager asked a question about Tuesday's work report. Answer it. | Home → the question, or My space → Work reports |
| 5 | A CV was marked "Needs review". Find out why. | The request → Candidates → the CV's evidence |
| 6 | Add a vendor to the Finance department's list of vendors. | Vendors → Department groups |
| 7 | Send yesterday's work report. | My space → Work reports |
| 8 | Approve a leave request from your team. | Approvals |
| 9 | A vendor uploaded a new trade licence. Check it. | Vendors → Documents to review |
| 10 | Make someone the head of the Digital department. | Administration → Organization |

---

## 2. Critique of today's sitemap

### Overall impression
The pieces are right, but they are organised by when each was built rather than by what people come to do. One request's life runs through four top-level paths, and three homes compete for "start here". The vendor portal and the revision 10 request page already show the better pattern: one record, with actions on it.

### Usability

| Finding | Severity | Recommendation |
| :--- | :--- | :--- |
| A request's life is spread over `requests`, `sourcing`, `selection` and `candidates`, with two evidence pages for the same CV | 🔴 Critical | One record page with sections in lifecycle order (section 5.2); everything else links into it |
| Three homes (`/app`, `/app/dashboard`, `/app/user-dashboard`) and four personal pages (`my-profile`, `profile`, `my-docs`, plus the leave and attendance self pages) | 🔴 Critical | One Home: actions first, then the role dashboard (5.1); one My space with tabs |
| Approvals split over four inboxes (`approvals`, `leave/approvals`, `attendance/approvals`, `hr-review`) | 🔴 Critical | One inbox with a type filter; employees track their own requests in My space |
| Module pages repeated as sibling routes (budget × 5, onboarding × 2, vendor documents × 2, document types × 2, security × 3) | 🟡 Moderate | One module page with tabs (`?tab=`) |
| Setup pages sit inside operational modules (`budget/master`, `leave/setup`) | 🟡 Moderate | Move them to Settings; Settings gets a home page |
| Placeholders reachable from the menu (`reports`, `administration/roles`, `administration/settings`) | 🟡 Moderate | Remove until built; hide unbuilt modules |
| Redirects to the org page filter by type number 2, 3 and 4, which no longer exist after the 15 Dec clean-up | 🟡 Moderate (broken) | Filter by type code |
| A start page and a route guide in front of the wizard add two clicks before the real work | 🟡 Moderate | "New request" opens the wizard; the route guide becomes a side panel (Q1) |
| 16 redirect page files and a launcher page (`requests/mine/new`) | 🟢 Minor | One redirect map; remove the launcher |
| The design-system kit is served at a public path | 🟢 Minor | Development builds only |

### Consistency

| Element | Issue | Recommendation |
| :--- | :--- | :--- |
| Names | `work-management` and `work-reports`; `procurement` and `sourcing`; `candidates` and `selection`; `my-profile` and `profile` | One name per thing, the one the specs use (section 4) |
| URL shape | Lists, records, tabs and actions use different patterns (`/budget/dept-budget`, `?view=grouped&type=3`, `/edit` pages that redirect) | The routing rules in section 3 |
| Where setup lives | Some in Settings, some in modules, some in Administration | Settings = how the system behaves; Administration = people, org and access |

### Visual hierarchy and accessibility
This review covers the sitemap, not screens. The rules every moved page keeps are in IA7: one H1 per page, tabs as real tablists, axe with no serious or critical issues, and 390 px with no sideways scroll.

### What works well
- The vendor portal: action-first Home, few tabs, an account sheet instead of many pages.
- Revision 10 already folds sourcing into the request page, and the specs already plan My space and one Approvals hub.
- The approvals hub and the request wizard are already single destinations.

### Priority recommendations
1. **The request record page as the hub** (IA3). It removes the most hopping, for the people who use the app most.
2. **One Home and one Approvals inbox** (IA2, IA4). Every role starts from what needs them.
3. **One redirect map and the lookup resolver** (IA1, IB1). It's cheap, and it makes every other merge safe for old links.

---

## 3. Routing rules

| Rule | Pattern | Example |
| :--- | :--- | :--- |
| R1 | A module's home is its list or overview | `/app/requests`, `/app/vendors` |
| R2 | A record is one page; its parts are sections with anchors | `/app/requests/[id]#candidates` |
| R3 | Tabs are a query, not a path | `/app/budget?tab=departments` |
| R4 | Small tasks open as panels on the page they belong to | `/app/requests/[id]?panel=amendment:[id]` |
| R5 | A multi-step task keeps its own page: the request wizard, a clarification answer, the evidence page, a scorecard | `/app/requests/[id]/edit` |
| R6 | Create is `/new` under its module; there is no separate edit page where a panel will do | `/app/vendors/new` |
| R7 | Setup lives in Settings; people, org and access live in Administration | `/app/settings/budget` |
| R8 | Old URLs keep working through one redirect map. A redirect that needs data goes through `/app/go/[kind]/[id]`, which checks access and answers 404 when the person can't see the target | `/app/sourcing/[caseId]` → `/app/go/case/[caseId]` |
| R9 | No page without a way in: every page is a menu entry, a tab, or reachable from a record | — |
| R10 | A module that isn't built is hidden (no menu entry, no route), never shown with fake data | Interviews until the selection UI exists |
| R11 | Breadcrumbs follow module › record › part | Requests › REQ-2026-0142 › Candidates |

---

## 4. The menu

The front end's navigation config (`lib/navigation/internal-nav.ts`) owns the internal menu (D9). Each entry keeps the visibility rule its page has today, and shows only to people who can open the page.

| Group | Entry | Opens | Who sees it | Now |
| :--- | :--- | :--- | :--- | :--- |
| — | **Home** | `/app` | Everyone | Yes |
| — | **Approvals** (badge) | `/app/approvals` | Today's rule for Approvals, plus anyone with attendance corrections assigned | Yes |
| — | **My space** | `/app/me` | Anyone linked to an employee | Yes |
| Hiring | **Requests** | `/app/requests` | Today's rules for My requests and All requests | Yes |
| Hiring | **Selection** | `/app/selection` (Search CVs, Fairness) | `SELECTION_TALENT_SEARCH` or `FAIRNESS_REPORT_VIEW`; each tab its own | Yes |
| Hiring | **Sourcing** | `/app/sourcing` | `SOURCING_VIEW_ALL` | Yes |
| Hiring | **Interviews** | `/app/interviews` | Panel members | When built |
| Workforce | **Employees** | `/app/employees` | Today's rule for Workforce | Yes |
| Workforce | **Work reports** | `/app/work-reports` | Today's rule (`canViewOutsourcedTeam`) | Yes |
| Workforce | **Onboarding** | `/app/onboarding` | `ONBOARDING_MANAGE`, line managers | When built |
| Vendors | **Vendors** | `/app/vendors` (Documents to review, Department groups) | `VENDOR_DOCUMENT_REVIEW`, or the department groups read succeeds (Procurement, administrators, department heads). Each tab its own | Yes |
| Finance | **Budget** | `/app/budget` | Today's rule | When connected (D7) |
| — | **Settings** | `/app/settings` (home of cards) | Today's rule for the Settings group | Yes |
| Administration | **Organization**, **Users**, **Grades and salaries**, **Security** | `/app/administration/…` | Today's rules | Yes |

---

## 5. The two pages everyone starts from

### 5.1 Home (`/app`) (as changed on 18 Dec, D13)

1. **One heading**, then **the person's dashboard:** the views from `/app/user-dashboard` that their roles map to (D12): Department head, Section head, HR, Requestor, Outsource team, opening on the highest. With one view there is no switcher. Four views still show sample data until wired (D6).
2. **Shortcuts:** New request (`REQUISITION_CREATE`) and their recent requests (request read permission).
3. **No dashboard view** (for example Finance, Procurement or an administrator alone): the heading, the shortcuts they can use, and a card for each module in their menu, so Home is never empty.
4. **Removed:** Needs you (D13). The IB1 endpoint `GET /home/needs-you` stays in the back end, unused, for later. The `/app/dashboard` widgets are dropped and their URL redirects to Home, as does sign-in.

### 5.2 Request page (`/app/requests/[id]`)

- **Header:** request number, role, status, and **the one next action** for this person, from the actions that are real today (Approve, Edit after a send-back, Review CVs).
- **Sections,** in lifecycle order, each shown only once its stage is reached and only when its data is real:
  1. **Overview:** the need, route, budget, and the vendors chosen (revision 10 V7).
  2. **Approvals:** the routing panel.
  3. **Vendors and CVs** (`#vendors`, `?line=`): revision 10 section 5, with the ranked CV list.
  4. **Candidates** (`#candidates`): shortlist, booking, recommendation and pick, when the selection screens are built.
  5. **Award and onboarding** (`#award`): when built.
  6. **Documents** (`#documents`): when the document pack is real (today it is demo data).
  7. **Activity.**
- **Panels:** add vendors. Amendment comes back as a panel when amendments are real.
- **Own pages,** under the request: the evidence (`/app/requests/[id]/candidates/[candidateId]`). The clarification answer comes back when clarifications are real.
- **Clean-up:** the page still has legacy demo-store paths (IA0); IA3 removes them. IA3 also checks that a requester can open the evidence of a CV on their own request (the page gate today is `SELECTION_VERIFY` or `SELECTION_DESIGN_MANAGE`; the API allows the requester, revision 10 R10-6).

---

## 6. Every page today, and where it goes

### Public, sign-in and candidate portal

| Today | Decision | Where it lives now | Note |
| :--- | :--- | :--- | :--- |
| `/` | Keep | `/` | Public landing |
| `/login` | Keep | `/login` |  |
| `/invitation` | Keep | `/invitation` |  |
| `/c/[token]` | Hidden until real | — | Runs on demo data (IA0). Returns with onboarding |
| `/resource-requests/kit` | Development only | `/dev/kit` | Not served in a production build (identity spec V20) |
| `/users` | Redirect | `/app/administration/users` |  |
| `/users/new` | Redirect | `/app/employees/new` |  |
| `/users/[id]` | Redirect | `/app/administration/users/[id]` |  |
| `/users/vendors` | Redirect | `/app/administration/users?type=vendor` | Target changes: vendor accounts become a filter |

### Home and My space

| Today | Decision | Where it lives now | Note |
| :--- | :--- | :--- | :--- |
| `/app` | Keep, reshaped | `/app` | The one Home: Needs you, then the role dashboard for the person's roles (from /app/user-dashboard) |
| `/app/dashboard` | Remove | `/app` | Demo data; dropped (decided 16 Dec) |
| `/app/user-dashboard` | Merge | `/app` | Its role views move to Home under Needs you. Four still show sample data until they are wired (D6, about 18 Dec) |
| `/app/my-docs` | Remove | `/app/me` | Browser-only list, never saved on the server (IA0). My space › Documents appears when the employee documents module serves a person's own files |
| `/app/my-profile` | Merge | `/app/me` | Live (/workforce/employees/me). Profile is My space's first tab |
| `/app/profile` | Merge | `/app/me/security` | Password, sessions, account details |
| `/app/work-management` | Merge | `/app/me/work-reports` | Live (/work-management/me). Keep the inquiry replies (ActionRequired) |
| `/app/work-management/add` | Merge | `/app/me/work-reports?date=` | Day form opens as a panel, not a page |
| `/app/attendance` | Merge | `/app/me/attendance` |  |
| `/app/leave` | Merge | `/app/me/leave` | Balances, apply, and "My requests" (the tracking half of leave/approvals) |

### Approvals

| Today | Decision | Where it lives now | Note |
| :--- | :--- | :--- | :--- |
| `/app/approvals` | Keep, reshaped | `/app/approvals` | One inbox: requests, leave, attendance, candidate selection, amendments; filter by type |
| `/app/approvals/[id]` | Redirect | `/app/approvals?task=[id]` | Target fixed: today it drops the task id |
| `/app/leave/approvals` | Merge | `/app/approvals?type=leave` | Leave already reaches the approval hub (IA0). Its employee tracking moves to My space › Leave |
| `/app/attendance/approvals` | Merge | `/app/approvals?type=attendance` |  |
| `/app/hr-review` | Redirect | `/app/approvals?tab=mine` |  |
| `/app/hr-review/[requestId]/send-back` | Redirect | `/app/requests/[requestId]` | Target fixed: today it loses the request |

### Requests (the hiring record)

| Today | Decision | Where it lives now | Note |
| :--- | :--- | :--- | :--- |
| `/app/requests` | Keep, reshaped | `/app/requests` | One list; views All, Mine, Needs my action |
| `/app/requests/mine` | Merge | `/app/requests?view=mine` |  |
| `/app/requests/mine/new` | Remove | `/app/requests/[draft]/edit, else /app/requests/new` | Launcher only; the ?draft= mapping is kept as a redirect rule |
| `/app/requests/start` | Remove | `/app/requests/new` | "New request" opens the wizard directly (Q1, decided 16 Dec) |
| `/app/requests/routes` | Merge | `/app/requests/new?panel=routes` | Becomes the side panel "How the 7 routes work" in the wizard and the list |
| `/app/requests/new` | Keep | `/app/requests/new` | The wizard |
| `/app/requests/[id]` | Keep, reshaped | `/app/requests/[id]` | The record hub: Overview, Approvals, Vendors and CVs, Candidates, Award and onboarding, Documents, Activity |
| `/app/requests/[id]/edit` | Keep | `/app/requests/[id]/edit` | Wizard on a draft or a sent-back request |
| `/app/requests/[id]/advice` | Redirect | `/app/requests/[id]/edit` |  |
| `/app/requests/[id]/documents` | Remove | `/app/requests/[id]` | Demo data (IA0). A Documents section appears when the document pack is real |
| `/app/requests/[id]/amendments/[amendmentId]` | Remove | `/app/requests/[id]` | Demo data (IA0). Returns as a panel when amendments are real |
| `/app/requests/[id]/clarifications/[clarificationId]` | Remove | `/app/requests/[id]` | Demo data (IA0). Returns as its own page when clarifications are real |
| `/app/requests/[id]/candidates/[candidateId]` | Keep | `/app/requests/[id]/candidates/[candidateId]` | The one evidence page (RU3) |

### Candidates, selection and sourcing

| Today | Decision | Where it lives now | Note |
| :--- | :--- | :--- | :--- |
| `/app/procurement` | Redirect | `/app/sourcing` | Target changes (today it goes to /app/sourcing/overview) |
| `/app/sourcing/overview` | Keep, reshaped | `/app/sourcing` | The overview takes the module's own path (My sourcing is gone since RU3); the old path redirects |
| `/app/sourcing/[caseId]` | Redirect (lookup) | `/app/go/case/[caseId]` | RU3 made it a redirect page with its own lookup; it moves to the one resolver |
| `/app/sourcing/[caseId]/candidates/[candidateId]/evidence` | Redirect (lookup) | `/app/go/candidate/[candidateId]` | RU3 redirect page; moves to the one resolver |
| `/app/sourcing/[caseId]/candidates/[candidateId]` | Redirect (lookup) | `/app/go/candidate/[candidateId]` | Added by RU3; moves to the one resolver |
| `/app/selection/candidates/[candidateId]/evidence` | Redirect (lookup) | `/app/go/candidate/[candidateId]` | Still a second evidence page today; Search CVs results open the request-scoped one instead |
| `/app/selection/search` | Keep, reshaped | `/app/selection?tab=search` | Selection module, tab Search CVs |
| `/app/selection/fairness` | Keep, reshaped | `/app/selection?tab=fairness` | Selection module, tab Fairness |
| `/app/candidates` | Remove | `/app/requests?view=mine` | Demo data (IA0) |
| `/app/candidates/interviews/plan/[requestId]` | Remove | `/app/requests/[requestId]#candidates` | Demo data (IA0); the URL carries the request |
| `/app/candidates/interviews/evaluate/[requestId]/[candidateRef]` | Remove | `/app/requests/[requestId]#candidates` | Demo data (IA0); the URL carries the request |

### Workforce

| Today | Decision | Where it lives now | Note |
| :--- | :--- | :--- | :--- |
| `/app/work-reports` | Keep | `/app/work-reports` | Manager module (Team, Inbox) |
| `/app/work-reports/[employeeId]` | Keep | `/app/work-reports/[employeeId]` |  |
| `/app/employees` | Keep | `/app/employees` |  |
| `/app/employees/new` | Keep | `/app/employees/new` | The single door for people and logins (identity spec) |
| `/app/employees/[employeeId]` | Keep | `/app/employees/[employeeId]` |  |
| `/app/employees/[employeeId]/edit` | Redirect | `/app/employees/[employeeId]` |  |
| `/app/workforce` | Remove | `/app/employees` | Demo data (IA0); no Placements tab |
| `/app/workforce/onboarding` | Hidden until real | — | Demo data (IA0). Returns with onboarding, then redirects to /app/onboarding |
| `/app/onboarding` | Hidden until real | — | Demo data (IA0). Returns with the onboarding screens |

### Budget

| Today | Decision | Where it lives now | Note |
| :--- | :--- | :--- | :--- |
| `/app/budget` | Hidden until real | — | Sample data (IA0). Returns with tabs Overview, Departments, Transactions when connected (decision D7) |
| `/app/budget/dashboard` | Hidden until real | — | Sample data (IA0); becomes the Overview tab when connected |
| `/app/budget/dept-budget` | Hidden until real | — | Sample data (IA0); becomes the Departments tab when connected |
| `/app/budget/transactions` | Hidden until real | — | Sample data (IA0); becomes the Transactions tab when connected |
| `/app/budget/master` | Merge | `/app/settings/budget` | Live. Keeps its own super-admin gate |

### Vendors

| Today | Decision | Where it lives now | Note |
| :--- | :--- | :--- | :--- |
| `/app/vendors` | Keep, reshaped | `/app/vendors` | Tabs: Documents to review, Department groups (both live). The directory runs on a browser-only demo store and is hidden (decision D8) |
| `/app/vendors/new` | Hidden until real | — | Browser-only demo store (IA0). Returns with the vendor directory |
| `/app/vendors/[vendorId]` | Hidden until real | — | Browser-only demo store (IA0). Returns with the vendor directory |
| `/app/vendor-documents` | Merge | `/app/vendors?tab=documents` |  |
| `/app/vendor-documents/[documentId]` | Merge | `/app/vendors/documents/[documentId]` | Same page, under its module |

### Reports

| Today | Decision | Where it lives now | Note |
| :--- | :--- | :--- | :--- |
| `/app/reports` | Remove | — | Placeholder: no data. Comes back when the reports module is built |

### Settings

| Today | Decision | Where it lives now | Note |
| :--- | :--- | :--- | :--- |
| `/app/settings` | Keep, reshaped | `/app/settings` | Settings home: cards grouped by area (was a redirect) |
| `/app/settings/approvals` | Keep | `/app/settings/approvals` |  |
| `/app/settings/approvals/[processId]` | Keep | `/app/settings/approvals/[processId]` | List and canvas as two views of one page |
| `/app/settings/approvals/[processId]/canvas` | Merge | `/app/settings/approvals/[processId]?view=canvas` |  |
| `/app/settings/requisitions` | Keep | `/app/settings/requisitions` |  |
| `/app/settings/sourcing` | Keep | `/app/settings/sourcing` |  |
| `/app/settings/department-vendors` | Merge | `/app/vendors?tab=groups` | Built by RU1; moves as it is to the Vendors module (Q3) |
| `/app/settings/document-types` | Keep, reshaped | `/app/settings/document-types` | Tabs: Employee, Company, Person (the vendor portal spec said one list) |
| `/app/settings/vendor-documents` | Merge | `/app/settings/document-types?tab=company` |  |
| `/app/settings/job-families` | Keep, reshaped | `/app/settings/job-families` | KSCR engine: tabs Job families, Job profiles, Certifications |
| `/app/settings/job-profiles` | Merge | `/app/settings/job-families?tab=profiles` |  |
| `/app/settings/functional-areas` | Redirect | `/app/settings/job-families` |  |
| `/app/settings/job-descriptions` | Redirect | `/app/settings/job-families` |  |
| `/app/leave/setup` | Merge | `/app/settings/leave` | Setup belongs in Settings |

### Administration

| Today | Decision | Where it lives now | Note |
| :--- | :--- | :--- | :--- |
| `/app/administration/master-data/organization` | Keep | `/app/administration/organization` | Shorter path; old path redirects |
| `/app/administration/master-data/organization/[id]` | Keep | `/app/administration/organization/[id]` |  |
| `/app/administration/master-data/business-units` | Redirect | `/app/administration/organization?view=grouped&type=BU_SECTOR` | Target fixed: type ids 2, 3, 4 no longer exist after the org clean-up |
| `/app/administration/master-data/departments` | Redirect | `/app/administration/organization?view=grouped&type=DEPARTMENT` | Target fixed (as above) |
| `/app/administration/master-data/sections` | Redirect | `/app/administration/organization?view=grouped&type=SECTION` | Target fixed (as above) |
| `/app/administration/master-data/salary-grade` | Keep, reshaped | `/app/administration/grades` | Tabs: Grades, Reference data |
| `/app/administration/master-data/salary-grade/create` | Keep | `/app/administration/grades/new` |  |
| `/app/administration/master-data/sg-masters` | Merge | `/app/administration/grades?tab=reference` |  |
| `/app/administration/users` | Keep, reshaped | `/app/administration/users` | Filter Internal or Vendor; bulk action "Give portal access" |
| `/app/administration/users/new` | Redirect | `/app/employees/new` |  |
| `/app/administration/users/[id]` | Keep | `/app/administration/users/[id]` |  |
| `/app/administration/users/import` | Remove | `/app/employees` | Retired by the identity spec; people are imported as employees |
| `/app/administration/users/vendors` | Merge | `/app/administration/users?type=vendor` |  |
| `/app/administration/portal-access` | Merge | `/app/administration/users?panel=portal-access` | A bulk action on Users |
| `/app/administration/identity-health` | Merge | `/app/administration/security?tab=identity` |  |
| `/app/administration/security-dashboard` | Merge | `/app/administration/security` | Tabs: Activity, Settings, Identity health |
| `/app/administration/security/settings` | Merge | `/app/administration/security?tab=settings` |  |
| `/app/administration/roles` | Remove | — | Placeholder. Comes back as Roles and permissions when that screen is built |
| `/app/administration/settings` | Remove | — | Placeholder |

### Vendor portal

| Today | Decision | Where it lives now | Note |
| :--- | :--- | :--- | :--- |
| `/vendor` | Keep | `/vendor` | Already redesigned (26 Nov): action-first |
| `/vendor/needs-you` | Keep | `/vendor/needs-you` |  |
| `/vendor/notifications` | Keep | `/vendor/notifications` |  |
| `/vendor/tenders` | Keep | `/vendor/tenders` |  |
| `/vendor/tenders/[invitationId]` | Keep | `/vendor/tenders/[invitationId]` |  |
| `/vendor/tenders/[invitationId]/cv` | Keep | `/vendor/tenders/[invitationId]/cv` |  |
| `/vendor/tenders/cvs` | Keep | `/vendor/tenders/cvs` |  |
| `/vendor/onboarding/[onboardingId]/documents` | Hidden until real | — | Demo data (IA0). Replaced by Awarded (vendor portal phase 2) |
| `/vendor/account/company` | Keep | `/vendor/account/company` |  |
| `/vendor/account/documents` | Keep | `/vendor/account/documents` |  |
| `/vendor/account/documents/[requirementId]` | Keep | `/vendor/account/documents/[requirementId]` |  |
| `/vendor/account/users` | Keep | `/vendor/account/users` |  |
| `/vendor/account/preferences` | Keep | `/vendor/account/preferences` |  |
| `/vendor/help` | Keep | `/vendor/help` |  |

---

## 7. Routes that appear

| Route | What | When it appears |
| :--- | :--- | :--- |
| `/app/me` (opens on Profile), `/app/me/leave`, `/app/me/attendance`, `/app/me/work-reports`, `/app/me/security` | My space and its tabs | IA2. Work reports only for outsourced employees |
| `/app/me/documents`, `/app/me/team` | My documents, My team | When the employee documents self mode and the team view exist |
| `/app/go/[kind]/[id]` | The lookup resolver (`case`, `candidate`; later `interview`, `onboarding`) | IA1 with IB1 |
| `/app/selection` | Search CVs and Fairness (Screening later) | IA5 |
| `/app/vendors/documents/[documentId]` | Vendor document check | IA5 |
| `/app/settings/budget`, `/app/settings/leave` | Budget and leave setup | IA6 |
| `/app/administration/organization`, `/app/administration/grades`, `/app/administration/security` | Shorter administration paths | IA6 |
| `/app/interviews`, `/app/interviews/[id]`, `/app/onboarding`, `/app/onboarding/[id]`, `/app/budget` | Modules that come back | When built or connected |

---

## 8. Decisions (16 Dec 2026)

| # | Question | Decision |
| :--- | :--- | :--- |
| Q1 | Remove the start page and the route guide page? | **Yes, both.** "New request" opens the wizard, and "How the 7 routes work" becomes a side panel in the wizard and on the Requests list |
| Q2 | One Home for everyone? | **Yes. Needs you first, then the role dashboards from `/app/user-dashboard`. The `/app/dashboard` content is dropped** |
| Q3 | Department vendor groups: under Vendors, not Settings? | **Yes.** RU1's screen moves as it is into a Vendors tab. Department heads see only that tab |
| Q4 | Leave and attendance approvals in the one Approvals inbox? | **Yes.** If attendance isn't on the approval engine, it shows as an "Attendance" filter fed by its own list. Employees follow their own requests in My space |
| Q5 | Pages IA0 finds running on demo data: remove now, and bring each back when its module is built on real data? | **Yes** (default kept) |
| D6 | Four role dashboards run on sample data (IA0) | **Keep them with their sample data for now** (decided 16 Dec): they are wired to real data in about two days, with UI changes coming. IA2 moves them as they are and adds only the role test on the switcher |
| D7 | The four budget screens are samples | Hidden until connected. Budget setup (live) moves to Settings now. A follow-up series connects them |
| D8 | The vendor directory is a browser-only demo | Hidden. Vendors shows Documents to review and Department groups. A follow-up series builds the directory on the vendor tables, first so Procurement can enter trade licence dates |
| D9 | Which menu owns navigation | The front-end config. IB1 only aligns the unused server registry: its My space routes point at the real tabs, and entries for pages that don't exist are switched off |
| D10 | Redirect rules | One rule table. 308 for merged pages; 307 for removed demo pages to the nearest real page; no redirect (404) for modules that come back at the same path; rules that carry state (`?draft=`, `?edit=`, the line, the process tab) keep it |
| D11 | Pages and menu: roles or permissions? (18 Dec) | **Permissions only.** A role is a named bundle of permissions. Every menu entry, tab and page gate checks the permission its API checks, with one spelling per permission. Before anything changes, IA8 lists for each role which entries would appear or disappear, and you approve that list |
| D12 | People with several roles (18 Dec) | Permissions and data scopes add up across all their roles. Roles still decide two things only: which dashboard views a person gets, and the head roles (HOD, SECTION_HEAD) granted with a unit's head. The switcher opens on the highest view, in this order: Department head, Section head, HR, Requestor, Outsource team |
| D13 | Needs you on Home (18 Dec) | **Removed.** Home is the role dashboard, New request and recent requests (5.1) |
| D11a | How much of D11 now (18 Dec) | **The clear rows** in `docs/reports/IA8-approved.md`. Held with today's rule: Work reports, KSCR settings, Budget setup, Leave setup, Grades and salaries, and the role views. Finance and HR specialist keep Requisition settings through a grant |

---

## 9. Order and dependencies

1. **RU3 is done** (the 16 Dec sitemap shows it).
2. **IA0 is done** (16 Dec). Its findings are in section 0a.
3. **IB1** (Antigravity): the Home "needs you" endpoint, the lookup resolver, and the menu registry entries. **IA1** (Codex) can run at the same time: the redirect map, the development-only kit, and the org links.
4. **IA2** Home and My space → **IA3** request page → **IA4** Approvals → **IA5** modules with tabs → **IA6** Settings and Administration → **IA7** the menu, the link crawl and the proof. 🛑
5. The tree test (1.3) runs during IA1 and IA2; its label changes go into IA7.
6. **Follow-up series** (not in IA), in the order I'd suggest:
   1. **Vendor directory on real data** (chosen 16 Dec as the next series): list, record and new vendor on the vendor tables, with trade licence dates. Revision 10 can't be used until vendors have licence dates.
   2. **Budget screens on real data:** switch off the budget fixtures and connect the four views to the budget API.
   3. Role dashboards: wired by the team in about two days (D6), outside this series.
   4. Request document pack, amendments and clarifications on real data.
7. **After IA7 (18 Dec):** IA8 ✅ (My space fails for everyone: the sign-in data loses the employee link, `/auth/me/context` reads a dropped column, and the SELF_* permissions don't exist; the persona users don't exist). Then `ia-01-self-service-permissions.sql` → IB2 (back end) → IA9 🛑.