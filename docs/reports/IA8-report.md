# IA8 · Access audit and D11 decision list

**DIEZ-BUILD-DB** was the first result of each database connection (`SELECT DB_NAME()`). Frontend e9ff0cf, backend e552e65. Read-only source and SQL review plus one requested authentication attempt per available IA7 identity. No grants, users, fixtures, application files or test files changed. Graphify identified the dashboard and sidebar auth dependencies. The graph predates IA7, so current source takes precedence.

## 1. My space

**Two independent failures.** The sidebar loses the employee link during session reconstruction. The page also depends on a SQL column absent in this build.

* `components/ui/layouts/InternalSidebar.tsx:54,74` passes `!!user?.employeeId` to `lib/navigation/internal-nav.ts:1113`. Search repeats it at `components/ui/global-search.tsx:91`. No role, permission, wildcard or administrator bypass controls this entry. There are no required permission holders to count for this menu rule.
* In backend `src/modules/auth/core/auth-core.repository.ts:63–74`, the login lookup joins the employee key to `auth.tbl_Users.linked_employee_id` and aliases the employee **code** as employee_id. The login response returns that code as employeeId (`auth-core.service.ts:381`). The session query at repository lines 148–166 selects neither employee key nor code, although line 208 reads employee_id. Neither sign-in nor refresh supplies employeeId to the claims builder (service lines 333, 558, 587–603).
* `app/actions/auth.ts:109` reads payload.employeeId. `context/AuthContext.tsx:244–261` prefers the reconstructed session over the login body. Reload at lines 112–144 can overlay a cached profile. With a fresh session, employeeId is undefined and linkedEmployee is false. Cached values cannot establish access.
* SQL counted 27 active INTERNAL accounts, 25 linked, all 25 joining an active, unarchived, nondeleted employee. Two unlinked. The separate backend self-service registry and self endpoints reference SELF_PROFILE_VIEW. No such catalog row, zero roles and zero directly covered users. The menu does not check it. SelfOnlyGuard also checks ownership and effective grants.

| Sample by unique user ID prefix | Active role codes | Linked and current outsourced assignment | Fresh employeeId / menu | Direct profile |
| --- | --- | --- | --- | --- |
| 4C5C8A35 | EMPLOYEE | Yes / yes | absent / hidden | context blocked |
| 505C8A35 | EMPLOYEE + SECTION_HEAD | Yes / yes | absent / hidden | context blocked |
| 565C8A35 | EMPLOYEE + HR | Yes / yes | absent / hidden | context blocked |

IDs are abbreviated to distinguish records without publishing full identifiers. Values combine database rows with code evaluation. No impersonation. The signed-in route can load its shell. `app/app/me/layout.tsx:5–7` and `lib/navigation/employee-access.server.ts:6–11` require /auth/me/context. Backend `employee-self-service/auth-me-context.repository.ts:35,47` reads u.employee_id. A zero-row projection reproduced SQL Server **207**, invalid column. On a non-OK response MySpace.tsx:13–30 withholds the profile tab and reports unavailable access. The usable profile therefore fails upstream of EmployeeDetailShell with id me. This is a source and database finding, not a browser observation for those three accounts.

## 2. IA7 persona authentication

`e2e/ia-proof.setup.ts:6,20–30` resolves a per-role environment variable. Only E2E_ADMIN_USER and the generic E2E_PERSONA_USER were populated as user variables. The generic identity has no verified role mapping. Resolved the same six earlier-suite identifiers in memory from request-flow-ap2.spec.ts, request-flow-page.spec.ts and vendor-portal.setup.ts. Compared both login columns using the repository predicate without the active filter to include disabled accounts. No credential exists to compare for an absent account.

| Environment key | Exists | Active | Locked | Active local credential | Shared password match | One login |
| --- | --- | --- | --- | --- | --- | --- |
| E2E_SECTION_HEAD_USER | No | — | — | — | N/A | 401 |
| E2E_DEPARTMENT_HEAD_USER | No | — | — | — | N/A | 401 |
| E2E_HR_USER | No | — | — | — | N/A | 401 |
| E2E_PROCUREMENT_USER | No | — | — | — | N/A | 401 |
| E2E_FINANCE_USER | No | — | — | — | N/A | 401 |
| E2E_VENDOR_USER | No | — | — | — | N/A | 401 |
| E2E_PANEL_USER | Unknown | — | — | — | Unknown | DEFERRED missing identifier |
| E2E_OUTSOURCED_USER | Unknown | — | — | — | Unknown | DEFERRED missing identifier |

401 cannot diagnose a bad password here. Admin was the successful IA7 control and uses its own credential. Candidate has no login surface. No retries or account changes.

For IA9, provision disposable ZZ_E2E identities through approved DEV setup using real APIs and environment credentials. Bind section and department heads to test units through head assignment, HR, procurement and finance to their scoped bundles, panel to PANEL_INTERVIEWER and a scoring assignment, outsourced to EMPLOYEE plus a current outsourced assignment, and vendor to VENDOR plus its own supplier. Verify effective context after one login. Track created IDs privately, expire sessions and remove only run-owned assignments and accounts in reverse order even on failure. Never substitute admin for a persona.

## 3. D11 approval list

### Gates and API contracts

Paths below are relative to /app. Shared session and record scope checks apply throughout. Read and mutation permissions stay separate. N denotes `lib/navigation/internal-nav.ts`. Its legacy rules are filtered at N941–1094 and projected at N1098–1142. Super administrators bypass legacy filters. Pure system administrators are excluded from requests, approvals and employees. The backend currently emits a wildcard for both administrator classes. This differs from direct grants.

| Surface and tabs | Current UI gate | API check or decision required |
| --- | --- | --- |
| Home | Signed-in internal user. Role views in §4. New request and recent requests use create permission | Home filters by effective capabilities. Use request read scope for recent records and REQUISITION_CREATE for creation |
| Approvals, mine, progress, completed, raised, request/leave/attendance filters | N495–556 combines approval or request grants with manager, head, HR, finance or procurement role. Pending assigned correction also shows entry. Tabs share parent | approval/hub/hub.controller.ts:34,66,85 requires APPROVAL_VIEW_OWN. Instance visibility also uses APPROVAL_VIEW_ALL. Preserve assignment checks on corrections and task actions |
| My space, profile, leave, attendance, work reports, security and sessions | Link in menu. Profile, leave and attendance require employee audience. Work reports requires outsourced. Security remains directly available with session | Context requires JWT. Self profile uses SELF_PROFILE_VIEW and ownership, updates SELF_PROFILE_UPDATE, self org SELF_ORG_VIEW. Registry lists SELF_SECURITY_MANAGE, not proof of a sessions API grant. Leave uses LEAVE_REQUEST_VIEW_OWN and LEAVE_REQUEST_CREATE where applicable. No verified single shared attendance or report grant |
| Requests, mine and all | N312–488 requires eligible role plus own/create or scope/all read aliases. Requestors, managers, heads, HR, finance, procurement and interview roles vary by branch | requisition/list/requisition-view.guard.ts:8–25 accepts own, scope, all, generic view, approval own/all, SOURCING_VIEW_ALL, SECURITY.ADMIN or admin. Preserve list row scope. Access to list does not authorize all records |
| Requests/new, record, edit, line and candidate detail, evidence | Create shortcut checks create aliases and pure-admin exclusion. Detail and edit rely on returned actions and state. CV review requires selected CVs and canViewCvs | REQUISITION_CREATE for creation. Keep ownership, editable state, subject and line checks. Selection controller:162,223,250 uses SOURCING_CV_VIEW, SELECTION_VERIFY or SELECTION_DESIGN_MANAGE depending on operation. Never infer evidence access from list access |
| Selection search and fairness | Either grant for entry, each tab checks its own | SELECTION_TALENT_SEARCH and FAIRNESS_REPORT_VIEW respectively |
| Sourcing and case drill-down | SOURCING_VIEW_ALL for entry, links into request records | SOURCING_VIEW_ALL for overview, SOURCING_MANAGE_OWN and case scope for own operations |
| go/[kind]/[id] | No menu. Signed-in resolver, supported kind only | navigation/resolve checks target visibility. Preserve denied or missing response |
| Employees, new, record, overview, documents, history and edit | N567–604 combines HR, manager or head with EMPLOYEE.VIEW or WORKFORCE.VIEW/MANAGE. New uses EMPLOYEE_CREATE. Self suppresses edits and history. History accepts EMPLOYEE_HISTORY_VIEW or EMPLOYEE_VERSION_VIEW | EMPLOYEE_VIEW with employee scope, EMPLOYEE_VIEW_ALL for wider scope. Create EMPLOYEE_CREATE, edit EMPLOYEE_UPDATE, documents EMPLOYEE_DOCUMENT_VIEW/MANAGE, sensitive data EMPLOYEE_SENSITIVE_VIEW, history EMPLOYEE_HISTORY_VIEW. Keep server section restrictions |
| Work reports, team, attendance, leave, employee detail | outsourced-team-preview.ts:407–453 accepts manager/head aliases, administrators, wildcard, OUTSOURCED_TEAM_VIEW or WORK_REPORT_VIEW_MANAGER | Team relationship and assignment scope required. Neither proposed team code was established as a common API grant. Hold for backend decision |
| Vendors, review, waiting/rejected/expiring, document record, department groups | VENDOR_DOCUMENT_REVIEW or successful group read. Each tab separately gated | Review permission matches. vendor-groups.service.ts:53–57,84,130 uses DEPARTMENT_VENDORS_MANAGE or unit authority. Keep head scope separate from global management |
| Settings home | N763–932 mixes administrator, HR, finance manager, executive and manager roles with settings, document, approval, security and request grants. Cards filtered independently | Show only if at least one destination is available. No standalone settings grant |
| Settings requisitions, approvals and process detail | Requisitions accepts admin, HR specialist/manager, finance manager, REQUISITION.VIEW or APPROVAL_DESIGN_VIEW. Approval design checks its own view | REQUISITION_SETTINGS_VIEW and REQUISITION_SETTINGS_MANAGE, APPROVAL_DESIGN_VIEW and APPROVAL_DESIGN_MANAGE respectively |
| Settings sourcing | View-all or manage | SOURCING_VIEW_ALL or SOURCING_SETTINGS_MANAGE for reads, manage alone for writes |
| Settings job families, profiles, certifications | SUPER_ADMIN, SYSTEM_ADMIN, HR or HR_SPECIALIST | KSCR controller:67–183 still uses roles with narrower write gates. Criteria endpoints separately check SELECTION_DESIGN_MANAGE or SELECTION_VERIFY. Hold role replacement |
| Settings leave types and plans | HR family or administrators plus LEAVE_PLAN_VIEW, super bypass | LEAVE_PLAN_VIEW, separate CREATE, UPDATE, DELETE. Read code absent in this build |
| Settings document types, employee, company, person | EMPLOYEE_DOCUMENT_TYPE_MANAGE or EMPLOYEE_FILES_ADMIN for employee. VENDOR_DOCUMENT_REQUIREMENTS_MANAGE for other two | Keep management grants. Document review or employee document read alone cannot authorize setup |
| Settings budget, fiscal years, periods, categories | Super administrator only, page and card | No verified equivalent across master APIs. Keep restriction. BUDGET.VIEW is not sufficient evidence |
| Administration organization and unit details | SYSTEM_ADMIN, ADMIN or ORG.VIEW plus super bypass | ORG.VIEW, separate ORG.CREATE, UPDATE, MOVE, DELETE, MANAGER.ASSIGN |
| Administration users, internal, vendor and user detail | USER.VIEW or USER_VIEW or administrator for internal. VENDORUSER.MANAGE for vendor | USER.VIEW and VENDORUSER.MANAGE respectively. Keep USER.CREATE, IMPORT, UPDATE, UNLOCK, DEACTIVATE and REACTIVATE independent |
| Grades and salaries, grades/new and reference data | Administrator or ORG.VIEW, both tabs inherit parent | SALARY_GRADE.GRADE.VIEW and CREATE, SALARY_GRADE.CONFIGURATION.VIEW, SALARY_GRADE.DEPLOYMENT_MODEL.VIEW by resource. Only deployment-model codes found in this build |
| Security activity, settings and identity health | Activity accepts administrator or SECURITY.VIEW. Settings SECURITY.ADMIN or wildcard. Identity IDENTITY_INTEGRITY_VIEW | SECURITY.DASHBOARD.VIEW, SECURITY.EVENTS.VIEW, SECURITY.SESSIONS.VIEW and SECURITY.FAILED_LOGINS.VIEW per panel. Keep SECURITY.ADMIN and IDENTITY_INTEGRITY_VIEW independent |

**Spellings.** Both forms exist for REQUISITION.CREATE ↔ REQUISITION_CREATE and REQUISITION.VIEW_OWN, .VIEW_SCOPE, .VIEW_ALL ↔ REQUISITION_VIEW_OWN, _SCOPE, _ALL. Prefer the underscore spelling in each pair. UI also uses EMPLOYEE.VIEW ↔ EMPLOYEE_VIEW and USER_VIEW ↔ USER.VIEW. Prefer EMPLOYEE_VIEW and USER.VIEW. SECURITY.VIEW differs from SECURITY.DASHBOARD.VIEW. REQUEST.VIEW, REQUEST.LIST_MINE, REQUEST.APPROVE and generic REQUISITION.VIEW are legacy checks with no proven one-to-one scope mapping. Never collapse scope, own and all.

### Role impact for approval

Active distinct users per currently effective assignment, including zero-use roles. Counts overlap. Compared each role alone using its database bundle and current navigation filter, retaining current wildcard semantics and data conditions. Changes below apply to visibility, not grants. Unresolved gates above are held constant. A dash means no established change under that assumption. Users with several roles can already have an entry through another role.

| Role | Users | Appears | Disappears |
| --- | ---: | --- | --- |
| EMPLOYEE | 25 | — | — |
| FINANCE | 2 | — | Requisitions settings and otherwise empty Settings |
| HOD | 2 | Employees | — |
| HR | 2 | Employees | — |
| HR_SPECIALIST | 1 | Employees | Requisitions settings |
| LINE_MANAGER | 1 | Employees | — |
| MAIN_INTERVIEWER | 0 | — | — |
| PANEL_INTERVIEWER | 0 | — | — |
| PROCUREMENT | 1 | Requests through sourcing or approval read | — |
| REQUESTOR | 2 | Approvals through APPROVAL_VIEW_OWN | — |
| SECTION_HEAD | 2 | Employees | — |
| SUPER_ADMIN | 1 | — | — |
| SYSTEM_ADMIN | 1 | Requests, Approvals, Employees and create shortcut under wildcard | — |
| VENDOR | 4 | — | — |
| VENDOR_ADMIN | 0 | — | — |

The two administrator roles are on the same multi-role account. No additional access for that account follows from removing the pure-system exclusion. Of 27 active internal accounts, 19 have EMPLOYEE alone, two have no active role, five have EMPLOYEE plus one of FINANCE, HOD, HR, REQUESTOR or SECTION_HEAD, and one combines all those roles with both administrator roles, HR_SPECIALIST, LINE_MANAGER and PROCUREMENT. This predicts Employees appears for three additional accounts, Approvals appears for one, Settings disappears for one. Actual overrides, delegation, scope and assignment state can change the result.

**Do not approve as a blanket conversion.** With SELF_PROFILE_VIEW alone My space stays absent for all ordinary users. If the link is restored first and the missing grant then required, My space disappears again for linked users without that grant. Removing unit exceptions could remove department groups for heads. Removing manager roles could remove Work reports. Dropping wildcard behavior could hide grade, leave and other administrator tabs. These need explicit contracts before a definitive permission-only delta is possible.

## 4. D12 dashboard

Read the effective role union from /auth/me/context after fixing its employee join. Backend auth-me-context.service.ts:72–82 resolves active roles and effective permissions. Preserve all authorized data scopes. auth-core.repository.ts:155 currently projects the user's unit, which cannot establish the union of all role scopes. Keep unit-head grants in the backend.

| Default priority | View | Current source codes or condition |
| ---: | --- | --- |
| 1 | Department head | HEAD_OF_DEPARTMENT, DEPARTMENT_HEAD, HOD |
| 2 | Section head | SECTION_HEAD |
| 3 | HR | HR, HR_SPECIALIST, HR_REVIEWER, HR_MANAGER |
| 4 | Requestor | REQUESTOR, DEPARTMENT_REQUESTOR, REQUESTER |
| 5 | Outsource team | Employee audience OUTSOURCED. EMPLOYEE alone does not establish it |

`components/oms/dashboard/UserDashboardPage.tsx:26–47` currently reads useAuth, pushes HR first, then department, section, requestor and outsourced, and falls back to the first eligible view. Show the switcher only for multiple eligible views. No role mapping exists for finance, procurement, interview or administrator alone. Retain a useful Home for zero eligible views.

## Fixes I propose

1. Backend auth-me-context.repository.ts:35,47 should select e.employee_code and join e.employee_id to u.linked_employee_id. Preserve active and archive predicates. Reconcile auth-core.repository.ts:148–166,208 and auth-core.service.ts:333,558,587 with the same contract. Do not conflate employee code and key.
2. Frontend AuthContext.tsx:123–144,244–261 should hydrate authoritative employee presence and effective permissions, excluding cached identity overrides. Share that result between InternalSidebar.tsx:74, global-search.tsx:91 and MySpace.tsx:13. Resolve missing grants with the database owner before switching gates.
3. Apply only approved D11 rows at internal-nav.ts:312–932,1098–1142, settings/page.tsx:12–33 and the tab and page guards above. Preserve server ownership checks. Use ia-proof.setup.ts:20–30 for disposable persona setup and cleanup.
4. At UserDashboardPage.tsx:31–43 apply D12 ordering. For the requested dashboard removal, remove the Needs you query and card block from HomeActions.tsx:31–69, retain New request and Recent requests where permitted and supply a single Home heading. Do not remove the vendor portal page. No UI change in this read-only stage.

## Risks

The auth context defect affects dashboard audience and direct access independently of menu visibility. Missing codes require a backend or data decision. The per-role list is a projection, not an impersonated crawl. No browser, lint or build run for this report-only task. Authentication attempts may generate normal service audit events. No IA9 approval inferred.
