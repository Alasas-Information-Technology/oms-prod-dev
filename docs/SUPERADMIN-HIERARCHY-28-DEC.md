# Admin hierarchy before UAT: review and proposal (28 Dec 2026)

Based on the functionality inventory of 28 Dec (`graph.json` of 21 Dec plus a live scan of `oms-backend`, `oms-prod-dev` and `kscr_cv_scorer`). Every route, page, permission and job in it was checked. It is a scan of the code, not a run of the app, so the security items in part 1 must be tested on the running system (task SA0).

---

## Part 1. What the software has today

### 1.1 The inventory adds up

| | Count | Check |
| :--- | :--- | :--- |
| Areas | 22 | All modules and pages are assigned to an area (none left over) |
| API routes | 668 | 623 in OMS + 45 in KSCR, as the totals say |
| Pages | 70 | 46 internal app, 13 vendor portal, 6 vendor data-collection link, 4 sign-in and invitation, 1 dev kit |
| Permissions | 120 | |
| Scheduled jobs | 11 | Employee changes and document expiry, retention, four KSCR jobs, CV drafts, sourcing deadlines and retention, vendor document expiry |

### 1.2 The 22 areas

| Area | What it does | Pages |
| :--- | :--- | :--- |
| Sign-in and sessions | Login, refresh, password policy, change password, own sessions | `/login`, `/invitation`, `/choose-password` |
| Identity and portal access | Portal access for employees (invite, disable, change email), identity integrity report and repair | none |
| Users and roles | Users, invitations, unlock, reset, roles, scopes, per-user overrides, import and export | Administration › Users |
| Security | Security dashboard, failed logins, sessions, security events, security settings | Administration › Security |
| Organisation | Units, unit types, managers, moves, export | Administration › Organization |
| Employees and documents | Directory, create, edit with history and rollback, photo, documents and files, document types, compliance, OCR, outsourced team | Employees, Settings › Document types |
| Self-service | My profile, team, my security, navigation and role-permission admin | My space (5 pages) |
| Employee data collection | Batches, vendor links, the vendor form, Excel and zip, review, import | 5 HR pages, 6 vendor-link pages |
| Requisitions | Request flow, advice, budget, finance step, settings, functional areas, job descriptions, KSCR job families and profiles | Requests (5), Settings › Requisitions |
| Sourcing | Tenders, CVs, settings, deadlines | Sourcing, Settings › Sourcing |
| Selection | Interviews, evaluation, verification, talent search, fairness | Selection |
| Vendors | Directory, groups, users, documents and their review, the vendor portal | Vendors (4), vendor portal (13) |
| Budget | Fiscal years, periods, categories, lines, currency | Settings › Budget |
| Job architecture and pay | Categories, designations, grades, tiers, deployment models, benefits, salary, appraisal, history | Grades (2), Settings › Job families |
| Leave | Types, plans, requests and decisions | Settings › Leave, My leave |
| Attendance and work reports | Attendance, work reports and their review | Work reports (2), My attendance, My work reports |
| Approvals | Process designer, engine, tasks, override, SLA job, the approvals hub | Approvals, Settings › Approvals (2) |
| Notifications and delegations | In-app and email notifications, delegations | none |
| Navigation and home | Menu, home, dashboard summary, deep links | Home, Settings |
| Festival themes | Themes, dates, colours, year review | Administration › Festival themes |
| Storage and platform | S3 storage, retention job, health, test-support | `/dev/kit` |
| KSCR CV scorer | The separate scoring service: ingestion, scoring, fairness, search, privacy, retention | none (service only) |

### 1.3 What needs fixing or checking before UAT

In order of risk. Each was found in the scan and is to be tested on the running system by SA0 before anything is changed.

| # | Finding | Why it matters |
| :--- | :--- | :--- |
| S1 | **The scan marks 69 business routes as open without sign-in:** fiscal years, budget periods, categories and lines, currency (create, change, delete), **salary entry (`/salary-entry/:empNo`, read and change)**, salary history, leave types, and every leave-request action including **decide**. | If true, anyone on the network can read and change salaries and approve leave. It may be the scanner misreading a decorator, so test first: each one without a token must answer 401. |
| S2 | **Role assignment has a permission but no permission check:** `POST` and `DELETE /authorization/users/:id/roles` declare `USER.ROLE.ASSIGN` with no guard listed. | If the guard isn't applied globally, any signed-in user could give themselves any role. Test with a user who lacks `USER.ROLE.ASSIGN`: must answer 403. |
| S3 | **The 24 HR data-collection routes show their permission but no guard.** | F4 showed 403s for missing employee-create permission, but not for missing `INTAKE_MANAGE`. Test with a signed-in user without it: must answer 403. |
| S4 | **Job and housekeeping routes without a check:** `POST /internal/jobs/identity-lifecycle` and `POST /workforce/internal/jobs/employee-files-staging-cleanup`. | Anyone signed in may be able to run jobs. |
| S5 | **Dev and test routes in the app:** `/auth-test/*` (7 routes), `/test-support/e2e/*` (2, including the purge), the `/dev/kit` page, a temporary "Test Jan 1" button in festival admin. KSCR's `/metrics` is public. | Each must be absent or answer 404 in production. |
| S6 | **Routes registered twice:** `POST /workforce/employees/:id/documents` (3 times, with 3 different guards), `GET /authorization/users/:id/roles`, `GET /workforce/employees/:id/portal-access`, `POST /internal/jobs/employee-document-expiry`, `GET /workforce/me/org`. | Only one handler answers; the others, and their guards, are dead code. If the wrong one wins, the wrong check applies. |
| S7 | **306 routes need only a sign-in.** Most use their own guards (employee self, document view, staging and others) that the scanner reads as names, so this number is too high. But budget (33 routes), attendance and work reports (17) and the outsourced team (8) show no permission at all. | Each area needs its own permission or its own scope check, tested. |
| S8 | **Permission spelling is mixed:** `REQUISITION.CREATE` and `REQUISITION_CREATE`, `VENDOR.VIEW` and `VENDOR_VIEW`, `REQUISITION.VIEW` and `REQUISITION_VIEW_*`. | Granting one spelling and checking the other gives "no access" by surprise. Pick one per pair and map the other. |
| S9 | **Platform jobs use `SECURITY.ADMIN`:** running the approval SLA job, retention and document expiry needs `SECURITY.ADMIN`. | With the new hierarchy, running platform jobs is the platform owner's alone (part 2). |
| S10 | **Stale text:** the inventory still describes the data-collection form as 8 steps; it has 6. | Cosmetic, but the inventory feeds the dashboards. |

---

## Part 2. The proposed hierarchy

### 2.1 The levels

| Level | Role code | Name on screen | Who | Sees | Can't |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 0 | `PLATFORM_OWNER` (new) | Platform owner | `suyogsanjeevanpp@gmail.com` | Everything, in every unit including the hidden Platform unit; the platform pages (part 4) | Be assigned, edited or removed by anyone below level 0 |
| 1 | `SUPER_ADMIN` (exists; code kept) | Super administrator | James | Every business page and setting, across the whole DIEZ organisation | See the Platform unit, platform accounts or platform pages; assign or edit level 0 or 1 |
| 3 | Every other role (HR, Procurement, Finance, Section head and so on) | As today | Everyone else | As their permissions and scope say | Anything above |

Role codes are never renamed once used, so `SUPER_ADMIN` keeps its code and only its name changes. If `ADMIN` is also used today, SA0 lists its holders and permissions and I propose where it goes.

### 2.2 Rules that make it a real hierarchy

1. **Rank on every role** (`masters.tbl_Roles.role_rank`: 0, 10, 100; the retired `SYSTEM_ADMIN` keeps 20). A user's rank is their best (lowest) active role.
2. **No upward or sideways power:** a user can assign only roles with a rank higher than their own (Super administrator can give rank-100 roles, not Super administrator). They can edit, lock, reset, disable or delete only accounts with a rank higher than their own. James can't change his own roles. Only the platform owner manages level 0 and 1 accounts, which is how James's email stays changeable by you only.
3. **The last one stays:** the last active Super administrator can't be disabled or lose the role.
4. **The Platform unit:** a separate top-level unit "Platform" outside the DIEZ tree (`masters.tbl_Org_Unit.is_platform = 1`). Every "all units" or "whole organisation" scope means every unit except platform units, unless the user is level 0. Lists, counts, pickers, exports, charts and search all read scope through that one rule.
5. **Platform accounts:** `auth.tbl_Users.is_platform_account = 1`. They don't appear in user lists, role-holder counts, pickers, approver choices, @mentions or exports for anyone below level 0.
6. **Audit stays honest:** what a platform account does is still recorded. Users below level 0 see the actor as "Platform support" instead of the name. Nothing is ever left out of the audit trail (see decision D1).
7. **Sign-in strength:** both levels 0 and 1 require MFA, if the app has it (SA0 checks). They should get short sessions and a sign-in alert email.
8. **Permission checks, not role checks:** the code never tests "is super admin". It tests permissions, and level 0 holds the platform permissions below. Any `isSuperAdmin` shortcut in the code is listed by SA0 and replaced.

### 2.3 New permissions (level 0 only)

| Code | Allows |
| :--- | :--- |
| `PLATFORM_DASHBOARD_VIEW` | The platform dashboard |
| `PLATFORM_SETTINGS_MANAGE` | Hidden settings and feature switches (2.4) |
| `PLATFORM_JOBS_RUN` | See and run the 11 scheduled jobs and the `/internal/jobs/*` routes (replaces `SECURITY.ADMIN` there) |
| `PLATFORM_DIAGNOSTICS_VIEW` | Health of the database, S3, mail, OCR and KSCR; queues; errors; identity integrity and its repair; "why can't this user see X" (permission explain) |
| `PLATFORM_ACCOUNTS_MANAGE` | Platform accounts and the level 0 and 1 users (James's email) |
| `PLATFORM_CATALOG_MANAGE` | The permission catalogue, role ranks, the menu registry |

### 2.4 The hidden settings (today mostly environment variables)

Moved into a platform settings table, with the environment able only to force a switch off, never on:
- **Switches:** import on/off, festivals on/off, the KSCR brain (advice) on/off, OCR on/off, new-vendor portal features.
- **Values:** the app display name, OCR confidence threshold, file size limits, intake link lifetime and lock time, retention days (intake, CV drafts, staging), the employee-number series (once DIEZ decides).
- **Mail:** sender name and address, a "send test email".

Every change records who and when, keeps history and needs a reason.

---

## Part 3. The two dashboards

### 3.1 Platform owner: on `/app`, first (changed 28 Dec)

The platform owner's home is `/app`. It shows this dashboard first, then the organisation dashboard of 3.2, then the usual home content. `/app/platform` redirects to `/app` for the platform owner, and the Platform menu has no Dashboard item.

| Panel | Shows |
| :--- | :--- |
| Environment | Database name, environment (dev, UAT, production), version and commit, storage provider and region, warning if test routes are on |
| Health | API, database, S3, mail, OCR, KSCR: up or down, response time, last check |
| Scheduled jobs | The 11 jobs: last run, result, duration, next run, "Run now" |
| Queues | KSCR outbox and sweep, approval SLA, notification failures, staging files waiting |
| Errors | 5xx in the last 24 hours, by route |
| Security signals | Failed-login spikes, replay events, locked accounts, sessions by device |
| Integrity | Identity drift, users with no scope, roles with no holders, permission spelling pairs, units with no manager, and whether the API baseline still matches |
| Switches | The current switches, with links to change them |

### 3.2 Super administrator: on `/app`, first

| Panel | Shows (whole DIEZ organisation, platform excluded) |
| :--- | :--- |
| People | Headcount (DIEZ staff and outsourced), joiners and leavers this month, documents expiring in 30 days |
| Vendors | Active and accredited, documents to review, documents expiring |
| Requisitions | Open requests by stage, overdue approvals |
| Approvals | Waiting past their time limit, by process |
| Data collection | Batches with invited, submitted, to review and approved counts |
| Access | Active, invited and locked users; who holds level 1 and 2; role changes this week |
| Security | Failed logins in 7 days, active sessions |
| Setup | Units without a manager, users without a scope, grades without amounts, settings never reviewed |
| Recent admin changes | The last 20 administrative changes from the audit |

---

## Part 4. Which pages belong to whom

| Group | Pages | Platform owner | Super administrator | Others |
| :--- | :--- | :--- | :--- | :--- |
| **Platform (new, hidden)** | the platform dashboard (shown on `/app`; `/app/platform` redirects there), `/app/platform/settings`, `/app/platform/jobs`, `/app/platform/diagnostics`, `/app/platform/accounts`, `/app/platform/catalog` | yes | no (not in the menu; 404) | no |
| **Dev only** | `/dev/kit` | dev and UAT only; gone in production | no | no |
| **Administration** | Users, user detail, Organization, unit detail, Security, Grades, new grade, Festival themes | yes | yes | only with the permission (for example HR or IT staff given USER.ROLE.ASSIGN), within their scope; rank-100 roles only |
| **Settings** | Settings home, Approvals and process detail, Budget, Document types, Job families, Leave, Requisitions, Sourcing | yes | yes | as granted |
| **Business work** | Home, Requests (5), Approvals hub, Employees (3), Vendors (4), Sourcing, Selection, Work reports (2), Employee data collection (5) | yes | yes, whole organisation | as their other roles give |
| **My space** | Me, My leave, My attendance, My work reports, My security | own | own | own |
| **Vendor portal and vendor link** | `/vendor/*` (13), `/intake/[token]/*` (6) | no (vendor accounts only; a read-only "view as vendor" can come later) | no | no |
| **Sign-in** | `/`, `/login`, `/invitation`, `/choose-password` | everyone | everyone | everyone |

---

## Part 5. The two accounts

**Platform owner** (`suyogsanjeevanpp@gmail.com`, existing user):
- gets the `PLATFORM_OWNER` role (rank 0), scoped to every unit;
- `is_platform_account = 1`;
- an employee record in the Platform unit, so that features that need an employee (self-service, approvals, CK_Users_Identity) work. The record has:
  - employee number `PLT0001`;
  - designation "Platform owner";
  - DIEZ staff, not outsourced;
  - created through the employee-create service.

It doesn't count in any headcount, chart or export, because it sits in the Platform unit.

**Super administrator: James:**
- a new user, display name "James";
- the `SUPER_ADMIN` role (rank 10), scoped to the DIEZ root unit;
- the email is a placeholder on dev (`james@diez.test`) and the real address on UAT and production, changeable by the platform owner only;
- his employee record: see decision D3.

---

## Part 6. Build order (once the decisions are made)

| Task | What |
| :--- | :--- |
| SA0 | Read-only: test S1 to S7 on the running system (calls without a token, and as a user without the permission); list the roles with holders and permissions, `isSuperAdmin` shortcuts, MFA, where scope is resolved, every "all units" query |
| SA1 | Fix S1 to S6 (each found hole closed and proven by a test that fails before and passes after) |
| SQL | `admin-01-hierarchy.sql` (by me): role ranks, `PLATFORM_OWNER`, `is_platform` on units, `is_platform_account` on users, the Platform unit, the six permissions, platform settings table and history |
| SA2 | Back end: the rank rules (2.2), scope exclusion of platform units, hidden platform accounts, audit "Platform support", platform permissions on `/internal/jobs/*`, platform settings API; the two accounts set up through the services |
| SA3 | Platform pages and dashboard |
| SA4 | Super administrator dashboard |
| SA5 | Tests: escalation attempts (James assigning `PLATFORM_OWNER`, editing your account, removing the last super admin, an HR user with role assignment giving Super administrator), visibility (James never sees the Platform unit, your account, your employee, or your name in audit), switches, jobs |

## Decisions (made 28 Dec)

- **D1.** The platform account is hidden from lists, counts, pickers and exports. Audit shows its actions as "Platform support" to everyone below the platform owner.
- **D2.** Platform owner (`PLATFORM_OWNER`) and Super administrator (`SUPER_ADMIN`).
- **D3.** James gets a new employee record in DIEZ's HR unit, linked to his user.
- **D4.** `SYSTEM_ADMIN` is retired. The hierarchy is three levels: Platform owner (0), Super administrator (10), everyone else (100). Role assignment (`USER.ROLE.ASSIGN`) can still be given to HR or IT staff under James, and they can assign only rank-100 roles. The SQL retires the role if nobody holds it; if someone does, SA2 stops and lists them for a decision.

The build is in `ADMIN-HIERARCHY-RUNBOOK.md` (SA0 to SA5) and `admin-01-hierarchy.sql`.