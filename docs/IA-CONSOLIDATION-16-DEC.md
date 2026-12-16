# Pages by module and action: the internal app, vendor portal and routing (16 Dec 2026)

**Status:** agreed on 16 Dec 2026 (section 8). Nothing is built from it until the read-only audit IA0 has run.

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

- **One home** that answers "what do I need to do now", instead of three dashboards. Below the actions, each person sees the dashboard for their role, taken from today's `/app/user-dashboard`. The `/app/dashboard` content is dropped.
- **One record page per thing.** A request page carries everything that happens to that request, from the need to the person joining: approvals, vendors and CVs, candidates, interviews, the pick, award, onboarding and documents. Today these are spread across `requests`, `sourcing`, `selection` and `candidates` pages.
- **One inbox** for every approval (requests, leave, attendance, candidate picks, amendments). Today there are four.
- **One "My space"** for everything about the signed-in person: profile, documents, leave, attendance, work reports, security. Today there are seven pages.
- **Modules with tabs** instead of sibling pages: Budget (4 pages become 1), Vendors (with documents to review and department groups), Selection, Security, Grades, Document types.
- **Setup goes to Settings** (budget setup, leave setup, job profiles), and **Settings gets a home page** instead of redirecting to approvals.
- **No placeholders and no demo pages** in the menu. A module that isn't built is hidden, never faked.
- **One redirect map.** 16 redirect page files and every merged URL move into one table, so old links and bookmarks keep working. The three links that need a lookup (an old case or candidate id) go through one resolver, `/app/go/[kind]/[id]`, which checks access.

**Numbers:**
- Internal app (`/app`): **93 routes today → 34 kept + 15 new ≈ 49**. Three of the new ones (Interviews, the scorecard, one onboarding) appear only when their module is built.
- The vendor portal stays as it is (14 routes).
- **Menu:** at most **17 entries** for an administrator. A section head sees about 6: Home, Approvals, My space, Requests, Interviews, Work reports.

| Keep | 38 |
| Keep, reshaped | 14 |
| Merge into another page (old URL redirects) | 36 |
| Already a redirect (moves into the one map) | 16 |
| Redirect through a lookup (`/app/go`) | 4 |
| Remove | 7 |
| Development only | 1 |
| **Total** | **116** |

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
| 4 | You interviewed someone yesterday. Give your scores. | Interviews (or Home → "Score …") |
| 5 | A CV was marked "Needs review". Find out why. | The request → Candidates → the CV's evidence |
| 6 | Add a vendor to the Finance department's list of vendors. | Vendors → Department groups |
| 7 | Send yesterday's work report. | My space → Work reports |
| 8 | Approve a leave request from your team. | Approvals |
| 9 | How much of your department's budget is committed? | Budget → Departments |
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

Built from the menu registry (`EMPLOYEE-SELF-SERVICE-PORTAL.md` section 5) if IA0 finds it in place; otherwise from the app's navigation config. Each entry shows only to people with the permission named.

| Group | Entry | Opens | Who sees it |
| :--- | :--- | :--- | :--- |
| — | **Home** | `/app` | Everyone |
| — | **Approvals** (badge) | `/app/approvals` | Anyone who can approve, or has a task |
| — | **My space** | `/app/me` | Anyone linked to an employee |
| Hiring | **Requests** | `/app/requests` | `REQUISITION_CREATE` or any request view |
| Hiring | **Interviews** | `/app/interviews` | Panel members (when built) |
| Hiring | **Selection** | `/app/selection` (Screening, Search CVs, Fairness) | HR selection permissions; each tab has its own |
| Hiring | **Sourcing** | `/app/sourcing` | `SOURCING_VIEW_ALL` |
| Workforce | **Employees** | `/app/employees` | Employee view permissions |
| Workforce | **Onboarding** | `/app/onboarding` | `ONBOARDING_MANAGE`, line managers ("My new joiners") |
| Workforce | **Work reports** | `/app/work-reports` | `WCR_VIEW_TEAM` or `WCR_VIEW_ALL` |
| Finance | **Budget** | `/app/budget` | Budget permissions |
| Vendors | **Vendors** | `/app/vendors` (Vendors, Documents to review, Department groups) | Vendor permissions; a department head sees only Department groups |
| — | **Settings** | `/app/settings` (home of cards) | Any settings permission |
| Administration | **Organization**, **Users**, **Grades and salaries**, **Security** | `/app/administration/…` | Administration permissions |

---

## 5. The two pages everyone starts from

### 5.1 Home (`/app`)

1. **Needs you:** one card per kind of task, each with a count, one sentence and one action, ordered by urgency. These come from the modules' own counts (IB1 builds one endpoint that gathers them):
   - approvals waiting for you;
   - your requests that need you (sent back, a question to answer, a draft about to expire);
   - new CVs to review on your requests;
   - interviews to score;
   - work reports to decide;
   - onboarding due, or documents to check;
   - vendor documents to review;
   - CVs waiting for screening;
   - for an employee: today's work report, or a leave request answered.
2. **Your dashboard:** today's `/app/user-dashboard`, moved as it is. It has a switcher between five role views:
   - Outsource team: own work activity, leave and attendance, shortcuts;
   - Requestor: requisition funnel, recent requests, assigned sections, leave, activity;
   - Section head: team attendance, work performance, requisition overview, activity;
   - Department head: overview, management attention, sections, activity;
   - HR: welcome and activity.

   Rules for the move:
   - The switcher lists only the views the person's roles allow, and opens on the highest one. With one view there is no switcher.
   - VP, shown today as "unavailable", is hidden until it is built (rule R10).
   - Widgets that list pending tasks (Requestor's "action items", Section head's "approval centre") give way to Needs you, so a task never shows twice. IA0 confirms which widgets these are.
   - "New request" sits in the header for people who can raise requests.
3. **Dropped:** the `/app/dashboard` widgets (decided 16 Dec). Their URL redirects to Home.

If one module's count fails, its card says "Couldn't load", and the others still show. With nothing to do, the card area reads "Nothing needs you right now", and the dashboard still shows.

### 5.2 Request page (`/app/requests/[id]`)

- **Header:** request number, role, status, and **the one next action** for this person (Approve, Answer the question, Review CVs, Book interviews, Pick, Record the award).
- **Sections,** in lifecycle order, each shown only once its stage is reached:
  1. **Overview:** the need, route, budget, and the vendors chosen (revision 10 V7).
  2. **Approvals:** the routing panel.
  3. **Vendors and CVs** (`#vendors`, `?line=`): revision 10 section 5.
  4. **Candidates** (`#candidates`): ranked list, shortlist, booking sheet, recommendation and pick (selection spec R-1, R-2, R-5).
  5. **Award and onboarding** (`#award`): the award form (R-7) and links to each person's onboarding.
  6. **Documents** (`#documents`): the document pack (was `/documents`).
  7. **Activity.**
- **Panels:** amendment (`?panel=amendment:[id]`), add vendors, booking.
- **Own pages,** under the request: the clarification answer, and the evidence (`/app/requests/[id]/candidates/[candidateId]`).

---

## 6. Every page today, and where it goes

### Public, sign-in and candidate portal

| Today | Decision | Where it lives now | Note |
| :--- | :--- | :--- | :--- |
| `/` | Keep | `/` | Public landing |
| `/login` | Keep | `/login` |  |
| `/invitation` | Keep | `/invitation` |  |
| `/c/[token]` | Keep | `/c/[token]` | Candidate portal |
| `/resource-requests/kit` | Development only | `/dev/kit` | Not served in a production build (identity spec V20) |
| `/users` | Redirect | `/app/administration/users` |  |
| `/users/new` | Redirect | `/app/employees/new` |  |
| `/users/[id]` | Redirect | `/app/administration/users/[id]` |  |
| `/users/vendors` | Redirect | `/app/administration/users?type=vendor` | Target changes: vendor accounts become a filter |

### Home and My space

| Today | Decision | Where it lives now | Note |
| :--- | :--- | :--- | :--- |
| `/app` | Keep, reshaped | `/app` | The one Home: "Needs you", then the person's role dashboard (from /app/user-dashboard) |
| `/app/dashboard` | Remove | `/app` | Its content is dropped (decided 16 Dec); the URL redirects to Home |
| `/app/user-dashboard` | Merge | `/app` | Its 5 role views (switcher) become Home, below Needs you (decided 16 Dec) |
| `/app/my-docs` | Merge | `/app/me/documents` |  |
| `/app/my-profile` | Merge | `/app/me` | Profile is My space's first tab |
| `/app/profile` | Merge | `/app/me/security` | Password, sessions, account details |
| `/app/work-management` | Merge | `/app/me/work-reports` | Employee side of work reports (IA0 confirms it is the WCR screen, not an older work log) |
| `/app/work-management/add` | Merge | `/app/me/work-reports?date=` | Day form opens as a panel, not a page |
| `/app/attendance` | Merge | `/app/me/attendance` |  |
| `/app/leave` | Merge | `/app/me/leave` | Balances, apply, and "My requests" (the tracking half of leave/approvals) |

### Approvals

| Today | Decision | Where it lives now | Note |
| :--- | :--- | :--- | :--- |
| `/app/approvals` | Keep, reshaped | `/app/approvals` | One inbox: requests, leave, attendance, candidate selection, amendments; filter by type |
| `/app/approvals/[id]` | Redirect | `/app/approvals?task=[id]` | Target changes: opens that task's decision panel |
| `/app/leave/approvals` | Merge | `/app/approvals?type=leave` | Approver half; the employee half is in My space |
| `/app/attendance/approvals` | Merge | `/app/approvals?type=attendance` |  |
| `/app/hr-review` | Redirect | `/app/approvals?tab=mine` |  |
| `/app/hr-review/[requestId]/send-back` | Redirect | `/app/approvals?tab=mine` |  |

### Requests (the hiring record)

| Today | Decision | Where it lives now | Note |
| :--- | :--- | :--- | :--- |
| `/app/requests` | Keep, reshaped | `/app/requests` | One list; views All, Mine, Needs my action |
| `/app/requests/mine` | Merge | `/app/requests?view=mine` |  |
| `/app/requests/mine/new` | Remove | `/app/requests/new` | Launcher only; drafts resume at /app/requests/[id]/edit |
| `/app/requests/start` | Remove | `/app/requests/new` | "New request" opens the wizard directly (Q1, decided 16 Dec) |
| `/app/requests/routes` | Merge | `/app/requests/new?panel=routes` | Becomes the side panel "How the 7 routes work" in the wizard and the list |
| `/app/requests/new` | Keep | `/app/requests/new` | The wizard |
| `/app/requests/[id]` | Keep, reshaped | `/app/requests/[id]` | The record hub: Overview, Approvals, Vendors and CVs, Candidates, Award and onboarding, Documents, Activity |
| `/app/requests/[id]/edit` | Keep | `/app/requests/[id]/edit` | Wizard on a draft or a sent-back request |
| `/app/requests/[id]/advice` | Redirect | `/app/requests/[id]/edit` |  |
| `/app/requests/[id]/documents` | Merge | `/app/requests/[id]#documents` | Document pack becomes a section of the request |
| `/app/requests/[id]/amendments/[amendmentId]` | Merge | `/app/requests/[id]?panel=amendment:[amendmentId]` | Opens as a panel on the request; approvers act from Approvals |
| `/app/requests/[id]/clarifications/[clarificationId]` | Keep | `/app/requests/[id]/clarifications/[clarificationId]` | A focused action page (answer, edit, preview the route); reached from the request's banner |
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
| `/app/candidates` | Merge | `/app/requests/[id]#candidates` | Each request's Candidates section; cross-request lists are Interviews (panel) and Selection (HR). IA0 decides if this is demo data (then removed) |
| `/app/candidates/interviews/plan/[requestId]` | Merge | `/app/requests/[id]#candidates` | Booking is a sheet on a shortlisted CV (selection spec R-2) |
| `/app/candidates/interviews/evaluate/[requestId]/[candidateRef]` | Merge | `/app/interviews/[interviewId]` | The scorecard (selection spec R-4) |

### Workforce

| Today | Decision | Where it lives now | Note |
| :--- | :--- | :--- | :--- |
| `/app/work-reports` | Keep | `/app/work-reports` | Manager module (Team, Inbox) |
| `/app/work-reports/[employeeId]` | Keep | `/app/work-reports/[employeeId]` |  |
| `/app/employees` | Keep | `/app/employees` |  |
| `/app/employees/new` | Keep | `/app/employees/new` | The single door for people and logins (identity spec) |
| `/app/employees/[employeeId]` | Keep | `/app/employees/[employeeId]` |  |
| `/app/employees/[employeeId]/edit` | Redirect | `/app/employees/[employeeId]` |  |
| `/app/workforce` | Merge | `/app/employees?tab=placements` | IA0 decides: real placements become a tab of Employees; demo data is removed |
| `/app/workforce/onboarding` | Merge | `/app/onboarding` | Two routes for one tracker |
| `/app/onboarding` | Keep | `/app/onboarding` | Onboarding list (selection spec O-1) |

### Budget

| Today | Decision | Where it lives now | Note |
| :--- | :--- | :--- | :--- |
| `/app/budget` | Keep, reshaped | `/app/budget` | Tabs: Overview, Departments, Transactions |
| `/app/budget/dashboard` | Merge | `/app/budget?tab=overview` |  |
| `/app/budget/dept-budget` | Merge | `/app/budget?tab=departments` |  |
| `/app/budget/transactions` | Merge | `/app/budget?tab=transactions` |  |
| `/app/budget/master` | Merge | `/app/settings/budget` | Setup belongs in Settings |

### Vendors

| Today | Decision | Where it lives now | Note |
| :--- | :--- | :--- | :--- |
| `/app/vendors` | Keep, reshaped | `/app/vendors` | Tabs: Vendors, Documents to review, Department groups |
| `/app/vendors/new` | Keep | `/app/vendors/new` |  |
| `/app/vendors/[vendorId]` | Keep | `/app/vendors/[vendorId]` |  |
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
| `/vendor/onboarding/[onboardingId]/documents` | Keep | `/vendor/onboarding/[onboardingId]/documents` | Until Awarded replaces it (vendor portal phase 2) |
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
| `/app/me`, `/app/me/documents`, `/app/me/leave`, `/app/me/attendance`, `/app/me/work-reports`, `/app/me/security` | My space and its tabs | IA2. Work reports only for outsourced employees |
| `/app/go/[kind]/[id]` | The lookup resolver (`case`, `candidate`, `interview`, `onboarding`) | IA1 with IB1 |
| `/app/selection` | Screening, Search CVs and Fairness | IA5. Screening appears when the screening queue is built |
| `/app/interviews`, `/app/interviews/[interviewId]` | My interviews and the scorecard | When the selection UI (FU3) is built; hidden until then |
| `/app/onboarding/[onboardingId]` | One onboarding | When FU onboarding is built |
| `/app/vendors/documents/[documentId]` | Vendor document check | IA5 |
| `/app/settings/budget`, `/app/settings/leave` | Budget and leave setup | IA6 |
| `/app/administration/organization`, `/app/administration/grades`, `/app/administration/security` | Shorter administration paths | IA6 |

---

## 8. Decisions (16 Dec 2026)

| # | Question | Decision |
| :--- | :--- | :--- |
| Q1 | Remove the start page and the route guide page? | **Yes, both.** "New request" opens the wizard, and "How the 7 routes work" becomes a side panel in the wizard and on the Requests list |
| Q2 | One Home for everyone? | **Yes. Needs you first, then the role dashboards from `/app/user-dashboard`. The `/app/dashboard` content is dropped** |
| Q3 | Department vendor groups: under Vendors, not Settings? | **Yes.** RU1's screen moves as it is into a Vendors tab. Department heads see only that tab |
| Q4 | Leave and attendance approvals in the one Approvals inbox? | **Yes.** If attendance isn't on the approval engine, it shows as an "Attendance" filter fed by its own list. Employees follow their own requests in My space |
| Q5 | Pages IA0 finds running on demo data: remove now, and bring each back when its module is built on real data? | **Yes** (default kept) |

---

## 9. Order and dependencies

1. **RU3 is done** (the 16 Dec sitemap shows it): sourcing pages are redirects, the evidence page lives under the request, and the department vendors screen is at `/app/settings/department-vendors`. The plan starts now.
2. **IA0**, read-only, in both checkouts: real or demo data for each page, menu source, links, components. 🛑 Send me the report before IA1.
3. **IB1** (Antigravity): the Home "needs you" endpoint, the lookup resolver, and the menu registry entries. **IA1** (Codex) can run at the same time: the redirect map, the development-only kit, and the org links.
4. **IA2** Home and My space → **IA3** request page → **IA4** Approvals → **IA5** modules with tabs → **IA6** Settings and Administration → **IA7** the menu, the link crawl and the proof. 🛑
5. The tree test (1.3) runs during IA1 and IA2; its label changes go into IA7.
