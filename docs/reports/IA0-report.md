# IA0 · Route and data audit

**Decision for section 6.** Keep the API-backed employee work log. Hold both onboarding pages, the vendor directory, all four budget views and four of five dashboard views out of production moves. Preserve the independent attendance queue. The existing sidebar does not consume the server menu.

## 1. Current routes

Frontend `a1d9783`, backend `1318304`. Source inspection only. Each file below is also the exact URL after stripping the leading `app` and trailing `/page.tsx`. Numbers in “From” refer to rows in this table. Menu IDs map to §3. I = internal session, V = vendor session via proxy.ts. Menu permissions are additional visibility rules, not proof of page enforcement. API paths are primary reads or actions relative to the frontend API base, including BFF aliases. R = static redirect (§7). Shared UI lists representative components, excluding common shell.

I traced href, push, replace and URL literals through page imports and checked named builders separately. “—” means no incoming reference found in that scan. References can be conditional, preview-only or in imported branches. Server-provided actions and external links cannot be enumerated by grep.

| # | Page file | Source | Guard | Menu or entry | From | Shared UI |
|---|---|---|---|---|---|---|
| 0 | `app/page.tsx` | static | public | — | 1 | LandingNav, HeroSection, FlexisIntro |
| 1 | `app/login/page.tsx` | /auth/login | public | — | 0, 2, 11 | Image, AnimatedThemeToggler, LoginForm |
| 2 | `app/invitation/page.tsx` | /authorization/invitations/accept | public · invitation validation | invitation flow | — | Link |
| 3 | `app/c/[token]/page.tsx` | fixture/demo src/lib/demo-data/queries.ts | public · demo lookup | external invitation | — | CandidatePortalWorkspace |
| 4 | `app/resource-requests/kit/page.tsx` | static UI samples | public | — | — | ReqButton, ReqField, ReqInput |
| 5 | `app/users/page.tsx` | R | public | — | — | — |
| 6 | `app/users/new/page.tsx` | R | public | — | — | — |
| 7 | `app/users/[id]/page.tsx` | R | public | — | — | — |
| 8 | `app/users/vendors/page.tsx` | R | public | — | — | — |
| 9 | `app/app/page.tsx` | fixture/demo lib/dashboard/api.ts | I | nav-dashboard, sidebar brand | 68, 100, 101 | DashboardPage |
| 10 | `app/app/dashboard/page.tsx` | fixture/demo lib/dashboard/api.ts | I | — | 0 | Button, RefreshCw, PageBarActions |
| 11 | `app/app/user-dashboard/page.tsx` | mixed, see §2 | I · no role filter | nav-user-dashboard, login success | 1 | OutsourceTeamDashboard, DashboardSwitcher, RequestorDashboard |
| 12 | `app/app/my-docs/page.tsx` | local lib/my-docs.ts | I | nav-my-docs, global search | 13, 53 | MyDocsWorkspace |
| 13 | `app/app/my-profile/page.tsx` | /workforce/employees/me | I · self | nav-my-profile | 11 | EmployeeDetailLoading, EmployeeDetailShell |
| 14 | `app/app/profile/page.tsx` | /authorization/users/:id, /auth/sessions, /authorization/credentials/change-password | I | AccountDropdown | — | ProfileTabs, PersonalInfoCard, SessionsTab |
| 15 | `app/app/work-management/page.tsx` | /work-management/me, /work-management/me/:date | I | nav-work-management | 11, 16 | WorkManagementWorkspace |
| 16 | `app/app/work-management/add/page.tsx` | /work-management/me, /work-management/me/:date | I | — | 11, 15 | WorkEntryEditor |
| 17 | `app/app/attendance/page.tsx` | /attendance/me, /attendance/corrections/pending | I | sub-attendance | 22 | AttendanceWorkspace |
| 18 | `app/app/leave/page.tsx` | /leave/form-context, /leave/types, /leave/requests/:id | I | sub-leave-main | 11, 13, 17, 21, 53, 82 | LeaveWorkspace |
| 19 | `app/app/approvals/page.tsx` | /approval/instances, /approval/instances/summary | I · APPROVAL_VIEW_OWN + visibility | nav-approvals, global search | 0, 31 | ApprovalInboxPage |
| 20 | `app/app/approvals/[id]/page.tsx` | R | I | — | — | — |
| 21 | `app/app/leave/approvals/page.tsx` | /leave/requests | I | sub-leave-approval | 11 | LeaveApprovalsWorkspace |
| 22 | `app/app/attendance/approvals/page.tsx` | /attendance/corrections/assigned | I · manager assignment | sub-attendance-approval | 49 | AttendanceManagerInbox |
| 23 | `app/app/hr-review/page.tsx` | R | I | — | — | — |
| 24 | `app/app/hr-review/[requestId]/send-back/page.tsx` | R | I | — | — | — |
| 25 | `app/app/requests/page.tsx` | /requisition/requests, /requisition/org-units | I | sub-my-requests, sub-all-requests, global search | 0, 9, 10, 11, 28, 30, 31, 32, 34, 35, 36, 55, 68, 100, 101 | RequestsPageWrapper |
| 26 | `app/app/requests/mine/page.tsx` | /requisition/requests | I | — | — | RequestsPageWrapper |
| 27 | `app/app/requests/mine/new/page.tsx` | R | I | — | — | SidebarInsetLoader, RedirectHandler |
| 28 | `app/app/requests/start/page.tsx` | /requisition/catalog, /requisition/requests | I | — | 29 | StartPage |
| 29 | `app/app/requests/routes/page.tsx` | /requisition/catalog | I | — | 28 | RouteExplorer |
| 30 | `app/app/requests/new/page.tsx` | /requisition/requests, /requisition/catalog, /requisition/request-catalog | I | global search | 11, 25, 26, 27, 28, 29, 32 | Wizard, SidebarInsetLoader, WizardWrapper |
| 31 | `app/app/requests/[id]/page.tsx` | /requisition/requests/:id, /:id/summary, /:id/sourcing + legacy demo paths | I · request visibility | global search | 9, 10, 25, 26, 28, 30, 32, 34, 35, 36, 37, 39, 46, 55, 56, 57 | RequestDetailPage, RequestSourcing, PageBarBreadcrumbs |
| 32 | `app/app/requests/[id]/edit/page.tsx` | /requisition/requests/:id, /requisition/requests/:id/draft | I | global search | 25, 26, 27, 30, 31 | Wizard, EditRequestWizard |
| 33 | `app/app/requests/[id]/advice/page.tsx` | R | I | — | — | — |
| 34 | `app/app/requests/[id]/documents/page.tsx` | fixture/demo components/oms/requests/request.mock-data.ts | I | — | 31 | PostHrDocumentPack |
| 35 | `app/app/requests/[id]/amendments/[amendmentId]/page.tsx` | fixture/demo src/lib/budget-amendment/api.ts | I | — | 46, 48 | BudgetAmendmentWorkspace |
| 36 | `app/app/requests/[id]/clarifications/[clarificationId]/page.tsx` | fixture/demo lib/clarification/api.ts | I | — | — | Loader2, ClarificationWorkspace |
| 37 | `app/app/requests/[id]/candidates/[candidateId]/page.tsx` | /selection/candidates/:id/evidence | I · SELECTION_VERIFY / SELECTION_DESIGN_MANAGE | — | 31 | CandidateEvidencePage |
| 38 | `app/app/procurement/page.tsx` | R | I | sub-procurement-portal | — | — |
| 39 | `app/app/sourcing/overview/page.tsx` | /sourcing/overview | I · SOURCING_VIEW_ALL | sub-sourcing-overview | 0 | MagicCard, Input, Search |
| 40 | `app/app/sourcing/[caseId]/page.tsx` | /sourcing/cases/:id + request sourcing (§5) | I · case access | — | — | — |
| 41 | `app/app/sourcing/[caseId]/candidates/[candidateId]/evidence/page.tsx` | /sourcing/cases/:id + request sourcing (§5) | I · case access | — | — | — |
| 42 | `app/app/sourcing/[caseId]/candidates/[candidateId]/page.tsx` | /sourcing/cases/:id + request sourcing (§5) | I · case access | — | 44 | — |
| 43 | `app/app/selection/candidates/[candidateId]/evidence/page.tsx` | /selection/candidates/:id/evidence | I · SELECTION_VERIFY / SELECTION_DESIGN_MANAGE | — | 44 | CandidateEvidencePage |
| 44 | `app/app/selection/search/page.tsx` | /selection/search | I · SELECTION_TALENT_SEARCH | nav-selection-talent-search | 37, 43 | Input, Button, Link |
| 45 | `app/app/selection/fairness/page.tsx` | /selection/fairness | I · FAIRNESS_REPORT_VIEW | nav-selection-fairness | — | Table, TableHeader, TableRow |
| 46 | `app/app/candidates/page.tsx` | fixture/demo src/lib/demo-data | I | nav-candidates, global search | 9, 10, 47, 48 | Loader2, CandidatePipelineWorkspace |
| 47 | `app/app/candidates/interviews/plan/[requestId]/page.tsx` | fixture/demo src/lib/interview-planning/api.ts | I | — | 46 | Loader2, InterviewPlanningWorkspace |
| 48 | `app/app/candidates/interviews/evaluate/[requestId]/[candidateRef]/page.tsx` | fixture/demo src/lib/interview-evaluation/api.ts | I | — | 46, 56, 57 | Loader2, InterviewEvaluationWorkspace |
| 49 | `app/app/work-reports/page.tsx` | /outsourced-team/overview, /outsourced-team/corrections, /outsourced-team/leaves | I · canViewOutsourcedTeam | nav-work-reports | 11, 50 | Avatar, AvatarFallback, Button |
| 50 | `app/app/work-reports/[employeeId]/page.tsx` | /outsourced-team/employees/:id | I · canViewOutsourcedTeam | — | 49 | Checkbox, PageBarBreadcrumbs, Button |
| 51 | `app/app/employees/page.tsx` | /workforce/employees | I | nav-employees | 11, 13, 52, 53 | EmployeesWorkspace |
| 52 | `app/app/employees/new/page.tsx` | /workforce/employees/lookups, /workforce/employees | I | global search | 51, 91 | EmployeeCreateConnector |
| 53 | `app/app/employees/[employeeId]/page.tsx` | /workforce/employees/:id | I | global search | 13, 51, 52, 91, 93 | EmployeeDetailShell |
| 54 | `app/app/employees/[employeeId]/edit/page.tsx` | R | I | — | — | — |
| 55 | `app/app/workforce/page.tsx` | fixture/demo src/lib/demo-data | I | global search | 9, 10, 56, 57 | WorkforceWorkspace |
| 56 | `app/app/workforce/onboarding/page.tsx` | fixture/demo src/lib/demo-data | I | — | 9, 10, 55 | WorkforceOnboardingWorkspace |
| 57 | `app/app/onboarding/page.tsx` | fixture/demo src/lib/demo-data | I | — | — | WorkforceOnboardingWorkspace |
| 58 | `app/app/budget/page.tsx` | fixture/demo lib/api/budget.ts | I | nav-budget, Budget[Control Center], global search | 9, 10, 61, 62 | GlassBackground, PeriodClosedNotice, BudgetKpiStrip |
| 59 | `app/app/budget/dashboard/page.tsx` | fixture/demo page constants | I | Budget[Dashboard] | — | SimpleKpiCard, BudgetDistributionChart, BudgetKpiCard |
| 60 | `app/app/budget/dept-budget/page.tsx` | fixture/demo page constants | I | Budget[Department Budgets] | 58, 83, 84 | SimpleKpiCard, DepartmentBudgetBarChart, DepartmentBudgetTable |
| 61 | `app/app/budget/transactions/page.tsx` | fixture/demo page INITIAL_TRANSACTIONS | I | Budget[Transactions] | — | TransactionKpiStrip, TransactionsTable, TransactionDetailPanel |
| 62 | `app/app/budget/master/page.tsx` | /v1/fiscal-years, /v1/budget-periods, /v1/budget-categories | I · useIsSuperAdmin | Budget[Master] | — | Inbox, FiscalYearTab, BudgetPeriodTab |
| 63 | `app/app/vendors/page.tsx` | fixture/demo local components/oms/vendors/vendor-ui-store.ts | I | nav-vendors, sub-vendors-directory, global search | 9, 10, 64, 65 | VendorsWorkspace |
| 64 | `app/app/vendors/new/page.tsx` | fixture/demo local components/oms/vendors/vendor-ui-store.ts | I | — | 63 | AddVendor |
| 65 | `app/app/vendors/[vendorId]/page.tsx` | fixture/demo local components/oms/vendors/vendor-ui-store.ts | I | global search | 9, 10, 63, 64 | VendorDetails |
| 66 | `app/app/vendor-documents/page.tsx` | /vendor-compliance/review | I · VENDOR_DOCUMENT_REVIEW | sub-vendor-documents-review | 67 | Button, Link, Badge |
| 67 | `app/app/vendor-documents/[documentId]/page.tsx` | /vendor-compliance/review/:id | I · VENDOR_DOCUMENT_REVIEW | — | 66 | Button, Link, ArrowLeft |
| 68 | `app/app/reports/page.tsx` | placeholder | I | nav-reports | 0, 9, 10 | ModuleUnderDevelopment |
| 69 | `app/app/settings/page.tsx` | R | I | — | 71, 72 | — |
| 70 | `app/app/settings/approvals/page.tsx` | /approval/config/processes | I · APPROVAL_DESIGN_VIEW | sub-approval-settings | 71, 72 | ApprovalProcessList |
| 71 | `app/app/settings/approvals/[processId]/page.tsx` | /approval/config/processes/:id | I · approval design access | — | 70 | ApprovalProcessEditor |
| 72 | `app/app/settings/approvals/[processId]/canvas/page.tsx` | /approval/config/processes/:id | I · approval design access | — | 71 | ApprovalProcessEditor |
| 73 | `app/app/settings/requisitions/page.tsx` | /requisition/settings | I | sub-requisition-settings | 74 | Switch, Select, SelectTrigger |
| 74 | `app/app/settings/sourcing/page.tsx` | /sourcing/settings, /sourcing/settings/history | I | sub-sourcing-settings | — | Loader2, History, Link |
| 75 | `app/app/settings/department-vendors/page.tsx` | /vendor-groups/departments | I · group access §5 | sub-department-vendors | — | GroupEditor, Dialog, Input |
| 76 | `app/app/settings/document-types/page.tsx` | /workforce/document-types | I · EMPLOYEE_DOCUMENT_TYPE_MANAGE / EMPLOYEE_FILES_ADMIN | sub-document-types-settings | 77 | DocumentTypesWorkspace |
| 77 | `app/app/settings/vendor-documents/page.tsx` | /vendor-compliance/requirements | I | sub-vendor-documents-settings | — | Building2, Users, Button |
| 78 | `app/app/settings/job-families/page.tsx` | /kscr/job-families | I | sub-kscr-job-families | 79 | Button, RefreshCw, Card |
| 79 | `app/app/settings/job-profiles/page.tsx` | /kscr/job-profiles, /kscr/job-families | I | sub-kscr-job-profiles | — | Button, RefreshCw, Card |
| 80 | `app/app/settings/functional-areas/page.tsx` | R | I | — | — | — |
| 81 | `app/app/settings/job-descriptions/page.tsx` | R | I | sub-job-descriptions-settings | — | — |
| 82 | `app/app/leave/setup/page.tsx` | /leave/types, /leave/plans | I | sub-leave-setup | — | LeaveSetupWorkspace |
| 83 | `app/app/administration/master-data/organization/page.tsx` | /organization/units, /organization/unit-types | I | sub-org, global search | 84, 85, 86, 87 | OrganizationPageContent, Button, ViewIcon |
| 84 | `app/app/administration/master-data/organization/[id]/page.tsx` | /organization/units/:id | I | global search | 83 | OrgUnitDetailView, PageBarBreadcrumbs |
| 85 | `app/app/administration/master-data/business-units/page.tsx` | R | I | — | — | — |
| 86 | `app/app/administration/master-data/departments/page.tsx` | R | I | — | — | — |
| 87 | `app/app/administration/master-data/sections/page.tsx` | R | I | — | — | — |
| 88 | `app/app/administration/master-data/salary-grade/page.tsx` | /salary-grade/grades, /salary-grade/configurations | I | sub-salary-grade | — | SalaryGradeWorkspace |
| 89 | `app/app/administration/master-data/salary-grade/create/page.tsx` | /salary-grade/grades | I | — | 88 | CreateGradePage |
| 90 | `app/app/administration/master-data/sg-masters/page.tsx` | /salary-grade/categories, /salary-grade/designations, /salary-grade/deployment-models | I | sub-sg-masters, sub-sg-masters-settings | — | SGMastersWorkspace |
| 91 | `app/app/administration/users/page.tsx` | /authorization/users | I | sub-users | 9, 10, 93, 94, 95 | UserAvatar, Link, RoleChip |
| 92 | `app/app/administration/users/new/page.tsx` | R | I | — | — | — |
| 93 | `app/app/administration/users/[id]/page.tsx` | /authorization/users/:id | I | — | 91, 97, 98 | Users, Button, Link |
| 94 | `app/app/administration/users/import/page.tsx` | static retirement notice | I | — | — | PageBarBreadcrumbs, ArrowLeft, Card |
| 95 | `app/app/administration/users/vendors/page.tsx` | /authorization/vendor-users | I · VENDORUSER.MANAGE | — | — | Button, PageBarBreadcrumbs, Users |
| 96 | `app/app/administration/portal-access/page.tsx` | /workforce/employees/portal-access/bulk | I | — | 91, 94 | Button |
| 97 | `app/app/administration/identity-health/page.tsx` | /administration/identity-integrity | I | — | — | GlassBackground, IdentityHealthPanel |
| 98 | `app/app/administration/security-dashboard/page.tsx` | /internal/security/dashboard, /internal/security/stream | I | sub-security-dashboard | 9, 10, 99 | GlassBackground, PageBarActions, Button |
| 99 | `app/app/administration/security/settings/page.tsx` | /security/settings, /security/settings/audit | I · SECURITY.ADMIN or wildcard | sub-security-settings | — | SecuritySettingsDashboard |
| 100 | `app/app/administration/roles/page.tsx` | placeholder | I | — | — | ModuleUnderDevelopment |
| 101 | `app/app/administration/settings/page.tsx` | placeholder | I | sub-system-settings | 9, 10, 84, 91, 93, 94, 95 | ModuleUnderDevelopment |
| 102 | `app/vendor/page.tsx` | /vendor/portal/home | V | VendorShell home | 0, 1, 103, 104, 110, 111, 113, 114, 115 | Button, Link, ChevronRight |
| 103 | `app/vendor/needs-you/page.tsx` | /vendor/portal/needs-you | V | — | 102 | Link, ArrowLeft, Button |
| 104 | `app/vendor/notifications/page.tsx` | /vendor/portal/notifications | V | shell bell | — | Link, ArrowLeft, Button |
| 105 | `app/vendor/tenders/page.tsx` | /vendor/sourcing/invitations | V | VendorShell tenders | 102, 103, 106, 108 | Link, Search, Input |
| 106 | `app/vendor/tenders/[invitationId]/page.tsx` | /vendor/sourcing/invitations/:id | V | — | 102, 105, 107 | Button, Link, ArrowLeft |
| 107 | `app/vendor/tenders/[invitationId]/cv/page.tsx` | /vendor/sourcing/invitations/:id/drafts | V | — | 106 | Link, Button |
| 108 | `app/vendor/tenders/cvs/page.tsx` | /vendor/sourcing/candidates | V | — | 105 | Link, ArrowLeft, Button |
| 109 | `app/vendor/onboarding/[onboardingId]/documents/page.tsx` | fixture/demo src/lib/vendor-documents/api.ts | V | — | 46, 56, 57 | VendorDocumentsWorkspace |
| 110 | `app/vendor/account/company/page.tsx` | /vendor/account/company | V | account.company | — | Link, ArrowLeft, Button |
| 111 | `app/vendor/account/documents/page.tsx` | /vendor/account/documents | V | account.documents | 112 | Link, ArrowLeft, Button |
| 112 | `app/vendor/account/documents/[requirementId]/page.tsx` | /vendor/account/documents, /vendor/account/documents/:requirementId | V | — | 111 | Button, Link, ArrowLeft |
| 113 | `app/vendor/account/users/page.tsx` | /vendor/account/users | V | account.users | — | Link, ArrowLeft, Button |
| 114 | `app/vendor/account/preferences/page.tsx` | /vendor/portal/me, /vendor/portal/me/preferences | V | account menu | — | Link, ArrowLeft, Button |
| 115 | `app/vendor/help/page.tsx` | /vendor/portal/help | V | account.help | 0, 110 | Button, Check, Copy |

## 2. Demo data and dashboard decisions

- **Hiring.** 3 reads getCandidatePortalData from demo-data/queries. 46 calls demo-data from CandidatePipelineWorkspace. 47–48 force USE_FIXTURES in both interview clients. 34 reads MOCK_REQUESTS in PostHrDocumentPack. 35–36 and 109 force USE_FIXTURES in the clients named above. None proves a live decision, answer, upload or document pack. 25–26 use live lists despite a persona provider. 31 has a live getRequestPage and summary plus legacy demo store paths (lib/requisition/api.ts defaults USE_FIXTURES to false). 19 only selects demoList outside production with ?demo=1.
- **People.** 55 calls listWorkforceMembers. 56 and 57 both mount WorkforceOnboardingWorkspace calling listOnboardingCases and getRequisition from src/lib/demo-data. 12 creates an initial document list and saves changes to localStorage. 63–65 share a demo-seeded browser-only vendor-ui-store. Neither local store proves server persistence. 15–16 use useWorkManagement → lib/work-management.ts → /work-management/me, including writes. 49–50 use useOutsourcedTeamPreview but fetch real overview and employee data. 17 uses use-attendance_try and getAttendanceMonth, not the legacy seed as its month source.
- **Finance.** 59–60 hard-code KPI values in their page files. 61 seeds transaction state from INITIAL_TRANSACTIONS. 58 uses useBudgetSummary and useBudgetPeriod, but lib/api/budget.ts sets USE_BUDGET_FIXTURES to true. All four operational budget screens are samples. 62 has API tabs and a demo persona fallback in useIsSuperAdmin. Keep real access checks. 68, 100, 101 are ModuleUnderDevelopment. 94 is a retirement notice.
- **Home.** 9 imports 10 directly. USE_DASHBOARD_FIXTURES is true. Only LandingFooter on / links to /app/dashboard. The main menu targets /app. Login targets /app/user-dashboard for internal users.

UserDashboardPage initializes local state to outsource-team on each mount. It renders that dashboard alone while user is absent. DashboardSwitcher filters availability, with no role test, ranking or saved choice. All signed-in internal roles can select every enabled view. Widget names below follow components/oms/dashboard. Each grouped fixture list has **no widget API**.

| View and access | Widgets and data | Pending work to replace |
|---|---|---|
| Outsource team · all internal | WelcomeBanner uses auth and employee profile /workforce/employees/me. WorkSummaryCards, WeeklyWorkActivity and QuickActions derive from /work-management/me and /leave/requests with local date logic and static links. RecentLeaveApplications uses /leave/requests. No separate attendance fetch here. | ActionRequired filters work entries by inquiry. Preserve amendment replies if the new card only counts today. |
| Requestor · all internal | Welcome, overview, requisition overview and funnel, distribution, recent requisitions, activity and leave use lib/fixtures/requestor-dashboard.fixtures.ts | RequestorActivity → RequestorActionRequired |
| Section head · all internal | Welcome, overview, attendance, work performance, requisition overview, activity, recent requests and leave use lib/fixtures/section-head-dashboard.fixtures.ts | SectionHeadApprovalCentre and SectionHeadActivity Pending Work |
| Department head · all internal | Welcome, overview, sections, funnel, workforce distribution, management attention, activity and leave use lib/fixtures/department-head-dashboard.fixtures.ts | ManagementAttention and Activity pending requisitions |
| HR · all internal | Welcome, overview, requisition funnel, attention, manpower demand, decision summary, distribution, Emiratisation, lifecycle and ActivityCentre use lib/fixtures/hr-dashboard.fixtures.ts | AttentionRequired, My Approvals, Leave Approvals and actionable Sent Back rows |
| VP · nobody | Unavailable option, no dashboard branch or API | None |

## 3. Menu and missing routes

InternalSidebar → getFilteredNavGroups → INTERNAL_NAV_GROUPS in lib/navigation/internal-nav.ts. The sidebar uses AuthContext and has cached/persona fallbacks. Parent predicates apply to children. A dash adds no test. Budget children lack IDs, so brackets give the config title. Super admins bypass predicates except the department query. Wildcard permissions satisfy permission checks.

- O excludes a pure system admin. A = SYSTEM_ADMIN or ADMIN. H = HR, HR_MANAGER, HR_SPECIALIST or HR_REVIEWER. D = HEAD_OF_DEPARTMENT or HOD. F = FINANCE_MANAGER, FINANCE or BUDGET_CONTROLLER. Leads = LINE_MANAGER or SECTION_HEAD. Procurement = PROCUREMENT or PROCUREMENT_OFFICER. Buyer adds VENDOR_MANAGER. Interviewer roles = MAIN_INTERVIEWER, PANEL_INTERVIEWER, INTERVIEWER.
- M = leads, D, H, F or procurement. P = DEPARTMENT_REQUESTOR, REQUESTOR, MAIN_INTERVIEWER or PANEL_INTERVIEWER. B = REQUISITION.VIEW, REQUISITION.VIEW_OWN, REQUISITION_VIEW_OWN or REQUEST.VIEW. S = REQUISITION.VIEW, REQUISITION.VIEW_SCOPE, REQUISITION_VIEW_SCOPE or REQUEST.VIEW. R = B or S or REQUEST.LIST_MINE. V in this menu = VENDOR.VIEW or PROCUREMENT.VIEW.
- Settings group requires successful groups access, A, HR, HR_SPECIALIST, HR_MANAGER, FINANCE_MANAGER, EXECUTIVE, MANAGER or any of APPROVAL_DESIGN_VIEW, APPROVAL_DESIGN_MANAGE, REQUISITION.VIEW, SECURITY.VIEW, EMPLOYEE_DOCUMENT_TYPE_MANAGE, EMPLOYEE_FILES_ADMIN, SOURCING_SETTINGS_MANAGE, SOURCING_VIEW_ALL, VENDOR_DOCUMENT_REQUIREMENTS_MANAGE, JOB_DESCRIPTION_MANAGE, FUNCTIONAL_AREA_MANAGE. Empty pathless groups disappear.

| Code or config | Label | Route | Permission or role | Group |
|---|---|---|---|---|
| nav-dashboard | Dashboard | /app | — | Main |
| nav-user-dashboard | User Dashboard | /app/user-dashboard | — | Main |
| nav-work-management | Work Management | /app/work-management | — | Main |
| nav-my-docs | My Docs | /app/my-docs | — | Main |
| nav-my-profile | Profile | /app/my-profile | — | Main |
| nav-attendance | Attendance | — | — | Main |
| sub-attendance | Attendance | /app/attendance | — | Main / Attendance |
| sub-attendance-approval | Attendance Approval | /app/attendance/approvals | — | Main / Attendance |
| nav-work-reports | Outsourced Team | /app/work-reports | — | Main |
| nav-leave | Leave Management | — | — | Main |
| sub-leave-main | Leave | /app/leave | — | Main / Leave Management |
| sub-leave-approval | Leave Approval | /app/leave/approvals | O + APPROVAL_VIEW_OWN or APPROVAL_VIEW_ALL (either with O) | Main / Leave Management |
| sub-leave-setup | Leave Setup | /app/leave/setup | (H or A) + LEAVE_PLAN_VIEW | Main / Leave Management |
| nav-requisitions | Requisitions | — | O + (R or M or P) | Main |
| sub-my-requests | My Requests | /app/requests?scope=mine | (M or P or EMPLOYEE) + (B or REQUEST.LIST_MINE or REQUISITION.CREATE or REQUISITION_CREATE) | Main / Requisitions |
| sub-all-requests | All Requests | /app/requests?scope=all | M + (S or REQUISITION.VIEW_ALL or REQUISITION_VIEW_ALL) | Main / Requisitions |
| nav-approvals | Approvals | /app/approvals | O + M + (S or APPROVAL_VIEW_OWN or APPROVAL_VIEW_ALL or REQUISITION.APPROVE or REQUEST.APPROVE) | Main |
| nav-budget | Budget | /app/budget | O + (F or D) + BUDGET.VIEW | Operations |
| Budget[Control Center] | Control Center | /app/budget | — | Operations / Budget |
| Budget[Dashboard] | Dashboard | /app/budget/dashboard | — | Operations / Budget |
| Budget[Department Budgets] | Department Budgets | /app/budget/dept-budget | — | Operations / Budget |
| Budget[Transactions] | Transactions | /app/budget/transactions | — | Operations / Budget |
| Budget[Master] | Master | /app/budget/master | FINANCE_MANAGER or SYSTEM_ADMIN or BUDGET.ALLOCATE | Operations / Budget |
| nav-candidates | Candidates | /app/candidates | O + (interviewer roles or H or procurement or D) + CANDIDATE.VIEW | Operations |
| nav-employees | Workforce | /app/employees | O + (H or leads or D) + (EMPLOYEE.VIEW or WORKFORCE.VIEW or WORKFORCE.MANAGE) | Operations |
| nav-vendors | Vendors | /app/vendors | O + (VENDOR_DOCUMENT_REVIEW or (V + buyer)) | Operations |
| sub-vendors-directory | Directory | /app/vendors | V | Operations / Vendors |
| sub-vendor-documents-review | Vendor documents to check | /app/vendor-documents | VENDOR_DOCUMENT_REVIEW | Operations / Vendors |
| sub-procurement-portal | Procurement Portal | /app/procurement | PROCUREMENT.VIEW or buyer | Operations / Vendors |
| nav-selection-talent-search | Search CVs by meaning | /app/selection/search | SELECTION_TALENT_SEARCH | Operations |
| nav-selection-fairness | Fairness report | /app/selection/fairness | FAIRNESS_REPORT_VIEW | Operations |
| nav-sourcing | Sourcing | — | SOURCING_VIEW_ALL | Operations |
| sub-sourcing-overview | Overview | /app/sourcing/overview | SOURCING_VIEW_ALL | Operations / Sourcing |
| nav-reports | Reports | /app/reports | O + (M except leads) + (REPORTS.VIEW or REPORT.VIEW) | Operations |
| nav-admin-group | Administration | — | A or USER.VIEW or USER_VIEW or ORG.VIEW or SECURITY.VIEW | Administration |
| sub-org | Organization | /app/administration/master-data/organization | A or ORG.VIEW | Administration / Administration |
| sub-salary-grade | Salary & Grade | /app/administration/master-data/salary-grade | A or ORG.VIEW | Administration / Administration |
| sub-sg-masters | S&G Masters | /app/administration/master-data/sg-masters | A or ORG.VIEW | Administration / Administration |
| sub-users | Users | /app/administration/users | A or USER.VIEW or USER_VIEW | Administration / Administration |
| sub-security-dashboard | Security Dashboard | /app/administration/security-dashboard | A or SECURITY.VIEW | Administration / Administration |
| nav-settings-group | Settings | — | — | Settings |
| sub-sourcing-settings | Sourcing Settings | /app/settings/sourcing | SOURCING_SETTINGS_MANAGE or SOURCING_VIEW_ALL | Settings / Settings |
| sub-requisition-settings | Requisition Settings | /app/settings/requisitions | A or HR_SPECIALIST or HR_MANAGER or FINANCE_MANAGER or REQUISITION.VIEW or APPROVAL_DESIGN_VIEW | Settings / Settings |
| sub-approval-settings | Approvals | /app/settings/approvals | APPROVAL_DESIGN_VIEW | Settings / Settings |
| sub-document-types-settings | Document Types | /app/settings/document-types | A or HR_MANAGER or EMPLOYEE_DOCUMENT_TYPE_MANAGE or EMPLOYEE_FILES_ADMIN | Settings / Settings |
| sub-department-vendors | Department vendors | /app/settings/department-vendors | groupsAccess.isSuccess | Settings / Settings |
| sub-vendor-documents-settings | Vendor documents | /app/settings/vendor-documents | VENDOR_DOCUMENT_REQUIREMENTS_MANAGE | Settings / Settings |
| sub-security-settings | Security Settings | /app/administration/security/settings | A or SECURITY.VIEW | Settings / Settings |
| sub-system-settings | System Settings | /app/administration/settings | A | Settings / Settings |
| nav-sg-masters-group | S&G Masters | — | — | Settings |
| sub-sg-masters-settings | S&G Masters | /app/administration/master-data/sg-masters | A or ORG.VIEW | Settings / S&G Masters |
| sub-job-descriptions-settings | Job descriptions | /app/settings/job-descriptions | JOB_DESCRIPTION_MANAGE | Settings / S&G Masters |
| nav-kscr-engine-settings | KSCR engine settings | — | — | Settings |
| sub-kscr-job-families | Job families | /app/settings/job-families | SYSTEM_ADMIN or HR or HR_SPECIALIST | Settings / KSCR engine settings |
| sub-kscr-job-profiles | Job profiles | /app/settings/job-profiles | SYSTEM_ADMIN or HR or HR_SPECIALIST | Settings / KSCR engine settings |

**Server registry.** ../oms-backend/src/modules/employee-self-service/menu/menu.registry.ts defines the following enabled ALL-audience entries. menu.repository.ts syncs masters.tbl_Menu_Item. GET /auth/me/context exposes the filtered menu. menu.service.ts requires roles and an employee link, then applies role mappings. These are source definitions, not a dump of live DB overrides.

| Code | Label | Route | Permission | Parent |
|---|---|---|---|---|
| ESS_MY_SPACE | My Space | — | — | — |
| ESS_HOME | Home | /app/me | SELF_PROFILE_VIEW | ESS_MY_SPACE |
| ESS_PROFILE | My Profile | /app/me/profile | SELF_PROFILE_VIEW | ESS_MY_SPACE |
| ESS_DOCUMENTS | My Documents (Working on it) | /app/me/documents | — | ESS_MY_SPACE |
| ESS_LEAVE | My Leave (Working on it) | /app/me/leave | — | ESS_MY_SPACE |
| ESS_APPROVALS | My Approvals | /app/approvals | APPROVAL_VIEW_OWN | ESS_MY_SPACE |
| ESS_TEAM | My Team | /app/me/team | SELF_ORG_VIEW | ESS_MY_SPACE |
| ESS_SECURITY | Security | /app/me/security | SELF_SECURITY_MANAGE | ESS_MY_SPACE |

**VendorShell.** English labels from messages/vendor/en.json. Company and utility links have no module test in the shell. The primary list uses me.modules, defaulting to Home and Tenders if absent.

| Key | Label | Route | Guard | Group |
|---|---|---|---|---|
| nav.home | Home | /vendor | modules.home | Work |
| nav.tenders | Tenders | /vendor/tenders | modules.tenders | Work |
| nav.awarded | Awarded | /vendor/awarded | modules.awarded | Work |
| nav.people | People | /vendor/people | modules.people | Work |
| nav.invoices | Invoices | /vendor/invoices | modules.invoices | Work |
| account.company | Company profile | /vendor/account/company | V | Company |
| account.documents | Company documents | /vendor/account/documents | V | Company |
| account.users | Users | /vendor/account/users | V | Company |
| account.help | Help | /vendor/help | V | Company |
| account.notifications | Notifications | /vendor/notifications | V | Utilities |
| account.preferences | Preferences | /vendor/account/preferences | V | Utilities |

**Absent.** No /app/me or child pages, /app/interviews, /app/screening or /app/onboarding/[id]. The nested candidate demos do not implement those routes. Awarded, People and Invoices also lack vendor pages.

## 4. Approval coverage

**Leave already enters the hub.** leave-requests.service.ts submits LEAVE_REQUEST to approvalEngine. ApprovalInboxPage calls /approval/instances without a subject constraint for All, plus /approval/instances/summary. The backend scopes the result to visible instances. lib/approval/subjectTypeRegistry.ts knows LEAVE_REQUEST but builds /app/leave/:id, which has no page. The separate LeaveApprovalsWorkspace reads /leave/requests and form context for both employee tracking and decisions. Preserve employee tracking and avoid fetching the same pending leave twice.

**Attendance has its own queue.** AttendanceManagerInbox calls GET /attendance/corrections/assigned and POST /attendance/corrections/decision. The attendance controller also has /corrections/pending. No attendance submission to the approval engine was found. Keep the assignment check and distinct decision method.

## 5. RU3 findings

- DepartmentVendorsPage mounts GroupEditor at /app/settings/department-vendors. InternalSidebar runs listDepartmentGroups. A successful GET /vendor-groups/departments makes Settings and sub-department-vendors visible, including for an eligible head without Vendors access. A role title alone does not suffice. VendorGroupsService checks DEPARTMENT_VENDORS_MANAGE or current head/acting assignment on the unit. A 403 hides the entry. Detail canManage gates edits and the available-vendor query.
- Rows 40–42 call lib/sourcing/request-links.server.ts → resolveSourcingRequest(caseId). GET /api/v1/sourcing/cases/:caseId supplies case.requisitionId. An unsuccessful read or missing ID yields notFound. GET /api/v1/requisition/requests/:id/sourcing then matches lines by caseId. Missing line or failed second read leaves lineNo undefined. Case opens the request with ?line=N#vendors or ?sourcingCase=:caseId#vendors. Candidate opens /app/requests/:id/candidates/:candidateId with optional line. Its /evidence child re-exports the parent. Neither uses candidate ID to find the request.
- Row 43 still renders CandidateEvidencePage directly. Search CVs (app/app/selection/search/page.tsx, line 49) uses candidateEvidenceHref when caseId exists (42), otherwise 43. RankedCandidatesTab links directly to 37. Sourcing overview already links to the request. Preserve the request access check in selection.controller.ts as well as evidence permissions.

## 6. Mountability of every Merge row

Numbers refer to §1. “Moves as is” describes component fit only. Fixture and local-only rows remain blocked for live use. A wrapper must reconcile headings, page bars, URL state or data scope before embedding. No props unless shown.

| # | Fit | Component and inputs | Read or constraint |
|---|---|---|---|
| 11 | needs a wrapper | UserDashboardPage + DashboardSwitcher(value,onChange) | useAuth and local state, split views per §2 |
| 12 | needs a wrapper | MyDocsWorkspace | useMyDocs, page heading and local persistence |
| 13 | needs a wrapper | EmployeeDetailShell(id=me, initialTab=overview, selfProfile) | useAuth, employee profile read, reconcile full detail shell |
| 14 | needs a wrapper | ProfilePage | useProfilePage, own profile and session tabs |
| 15 | needs a wrapper | WorkManagementWorkspace | useWorkManagement, heading and add links |
| 16 | needs a wrapper | WorkEntryEditor(initialDate,editId) | useWorkManagement, convert back navigation to panel close |
| 17 | needs a wrapper | AttendanceWorkspace | useAttendance, page breadcrumbs |
| 18 | needs a wrapper | LeaveWorkspace | getLeaveFormContext/getLeaveTypes, page bar and heading |
| 21 | needs a wrapper | LeaveApprovalsWorkspace | getLeaveRequests + getLeaveFormContext, split employee and approver views |
| 22 | needs a wrapper | AttendanceManagerInbox | getManagerAttendanceApprovals, filter and heading |
| 26 | moves as is | RequestsPageWrapper(initialFilter=mine) | RequestsList useQuery, same list as host |
| 29 | needs a wrapper | RouteExplorer | useCatalog, standalone back and start links |
| 34 | needs a wrapper | PostHrDocumentPack(requestId) | getRequestById mock, page navigation |
| 35 | needs a wrapper | BudgetAmendmentWorkspace(requestId,amendmentId) | useBudgetAmendment and preview, panel navigation |
| 46 | needs a wrapper | CandidatePipelineWorkspace | demo list across requests, scope required |
| 47 | needs a wrapper | InterviewPlanningWorkspace(requestId) | useInterviewPlanning, dedicated frame and tray |
| 48 | needs a wrapper | InterviewEvaluationWorkspace(requestId,candidateRef,initialFixtureKey) | useInterviewEvaluation, resolve real interview first |
| 55 | needs a wrapper | WorkforceWorkspace | listWorkforceMembers, own directory and filters |
| 56 | moves as is | WorkforceOnboardingWorkspace | listOnboardingCases, identical host |
| 59 | moves as is | BudgetDashboard | grid of constants, no hook |
| 60 | moves as is | DeptBudget | grid of constants, no hook |
| 61 | needs a wrapper | BudgetTransactionsPage | local seeded state, usePageBar |
| 62 | needs a wrapper | BudgetMasterPage | useIsSuperAdmin, FiscalYearTab and period/category tabs own search params |
| 66 | needs a wrapper | VendorDocumentsReviewPage | getReviewList, local tab, paging and detail links |
| 67 | moves as is | VendorDocumentReviewDetailPage | useParams(documentId), getReviewDetail, same standalone page, update return link |
| 72 | moves as is | ApprovalProcessEditor(processId,canvas=true) | useQuery getApprovalProcess + useApprovalDraft, update alternatePath |
| 75 | needs a wrapper | DepartmentVendorsPage → GroupEditor(id,userId) | useQuery listDepartmentGroups, remove duplicate h1 |
| 77 | needs a wrapper | VendorDocumentSettingsPage | useQuery getRequirementPage, parent must drive scope |
| 79 | needs a wrapper | KscrJobProfilesPage | listJobFamilies/listJobProfiles/getJobProfile, heading and selection |
| 82 | moves as is | LeaveSetupWorkspace | getLeaveTypes/getLeavePlans/getHolidayCalendars, standalone setup route |
| 90 | needs a wrapper | SGMastersWorkspace | usePageBarDispatch, SGMasterDataWorkspace calls getAll by kind |
| 95 | needs a wrapper | VendorUsersPage | useVendorUsers, usePermission, standalone directory and crumbs |
| 96 | needs a wrapper | PortalAccessBulkPage | portalAccessBulk, own heading and batch state |
| 97 | moves as is | IdentityHealthPanel | fetchReport via effect, omit outer GlassBackground |
| 98 | needs a wrapper | SecurityDashboard | securityApi.getDashboard and event stream, page actions and cleanup |
| 99 | needs a wrapper | SecuritySettingsDashboard | useSecuritySettings, retain server getAuthSession and SECURITY.ADMIN or wildcard |

## 7. Existing redirects

Page numbers are sources in §1. Targets below are current, before any consolidation.

| Source | Current destination | Finding |
|---|---|---|
| 5, 6, 7, 8 | /app/administration/users, /app/employees/new, /app/administration/users/:id, /app/administration/users/vendors respectively | 6 also in config |
| 20 | /app/approvals | Drops task ID |
| 23, 24 | /app/approvals?tab=mine | Send-back loses request context |
| 27 | /app/requests/:draft/edit if ?draft exists, else /app/requests/new | Client replace |
| 31, 33 | /app/requests/:id/edit | RequestDetailPage only for DRAFT, advice unconditional |
| 38 | /app/sourcing/overview | Existing page |
| 40, 41, 42 | /app/requests/:id with vendors anchor or request candidate evidence | Exact lookup and fallbacks in §5. 43 is not a redirect. |
| 54 | /app/employees/:employeeId?edit=:tab with optional field | Defaults to personal |
| 69 | /app/settings/approvals | Index redirects today |
| 70 with processId | /app/settings/approvals/:processId | versions becomes history, preserves history, rules, used-for and step |
| 80, 81 | /app/settings/job-families | permanentRedirect |
| 85, 86, 87 | /app/administration/master-data/organization?view=grouped&type=2, 3, 4 respectively | **Broken shortcuts** assume database IDs. global-search.tsx repeats them. OrgGroupedView.tsx lines 67–78 already maps codes to IDs. Use BU_SECTOR, DEPARTMENT, SECTION. |
| 92 | /app/employees/new | Also in config |

**next.config.ts** has two temporary rules and twelve permanent aliases. No separate middleware.ts.

| Source | Target | HTTP |
|---|---|---|
| /users/new | /app/employees/new | 307 |
| /app/administration/users/new | /app/employees/new | 307 |
| /vendor/requisitions | /vendor/tenders | 308 |
| /vendor/requisitions/:id | /vendor/tenders/:id | 308 |
| /vendor/submissions | /vendor/tenders/cvs | 308 |
| /vendor/submissions/history | /vendor/tenders/cvs | 308 |
| /vendor/history | /vendor/tenders/cvs | 308 |
| /vendor/profile | /vendor/account/company | 308 |
| /vendor/documents | /vendor/account/documents | 308 |
| /vendor/support | /vendor/help | 308 |
| /vendor/contracts | /vendor | 308 |
| /vendor/onboarding | /vendor | 308 |
| /vendor/rates | /vendor | 308 |
| /vendor/submissions/:id/interview | /vendor | 308 |

**proxy.ts.** Matched protected pages without a valid session go to /login. A vendor entering /app goes to /vendor and an internal user entering /vendor goes to /app. API errors have separate responses. /login returns early, so the later signed-in login redirect to /vendor or /app is unreachable. LoginForm sends successful sessions to /vendor or /app/user-dashboard. AuthContext and API logout redirect to /login. EmployeeDetailShell can replace an alias with /app/employees/:canonicalId. AdviceScreen replaces with /app/requests/:id after success if mounted. Same-path replacements for budget, master, user tabs and employee edit query cleanup are state changes.

## 8. Home counts

Checked controllers and services under ../oms-backend/src/modules. Routes here are Nest paths without deployment prefixes. A total is usable only if its population matches the task.

| Kind | Count today | Evidence and limit |
|---|---|---|
| Approvals waiting | Yes | GET /approval/instances/summary counts.mine matches the hub. /approval/inbox/counts gives task badges. Choose one unit. Neither includes attendance. GET /attendance/corrections/assigned supplies separate rows. |
| Own requests | Partial | GET /requisition/requests?scope=mine tabs.requireAction counts sent-back lines at request grain (list.repository.ts lines 54–55, 502, 542, 1024). No combined unanswered question or expiring draft count. /requisition/requests/open-count includes all draft, submitted and sent-back requests. |
| New CVs on own requests | No | GET /requisition/requests/:id/sourcing and /selection/cases/:caseId/candidates are detail lists. No caller-wide unread count. |
| Interviews to score | No | Fixture evaluation only. No assigned scoring queue found. |
| Work reports to decide | No exact count | GET /outsourced-team/overview returns workReportsSubmitted per member. /outsourced-team/employees/:employeeId supplies daily reviewStatus. Submitted includes reviewed work. |
| Onboarding due or documents to check | No combined count | Tracker and onboarding documents use fixtures. Employee file reads are record scoped. |
| Vendor documents | Yes | GET /vendor-documents/review?tab=WAITING returns counts.WAITING from document-review.repository.ts. Frontend alias /vendor-compliance/review. Restrict to reviewers. |
| Screening | No | Selection case and search results are not a waiting queue. |
| Employee work today | Derivable, no count | GET /work-management/me/:date or /work-management/me gives own records. Define due days, leave and inquiries before deriving zero or one. |
| Employee leave answered | No exact count | GET /leave-requests gives status rows. GET /notifications/count is not specific to newly answered leave. Define the read boundary. |

**Verification.** Static inventory PASS. In-memory comparison of section 6 with find app -name page.tsx matched all 116 paths. Grep and import tracing covered page links, 55 internal config nodes, eight ESS entries, all 36 Merge rows and 14 config redirects. Playwright NOT RUN because IA0 lists no test IDs. TypeScript and ESLint NOT RUN because only Markdown changed. No code changed and no files removed. No live data or access tests. The report commit is the revision adding this file, retrievable with `git log -1 --format=%h -- docs/reports/IA0-report.md`.

## Spec changes I suggest

1. Amend sections 4–6 to distinguish live, local-only and fixture content. Keep Work Management. Hide both onboarding aliases, candidate demos and vendor onboarding documents until real. Keep live vendor review and department groups independent from the local directory. Hold all four operational budget pages until connected. Keep the API-backed master setup. Reconcile My Docs with employee files before retiring local storage.
2. Define Home eligibility and role order explicitly. Four views have no live widgets. Preserve work inquiries and avoid presenting empty switcher choices. Start with exact counts in §8 and name the sent-back subset accurately.
3. Decide which menu owns internal navigation. The ESS registry alone excludes unlinked users. Define /app/me versus /app/me/profile, team and security destinations. Keep separate permission checks for each tab and deep link.
4. Replace the fixed redirect-file count with §7. Keep draft, edit, field, line and process state. Define a safe destination for /app/candidates without a request ID, and for evaluation without an interview ID. Resolve the conflict between permanent redirects and placeholder 404s before IA1.

## Risks

- Menu visibility differs from route enforcement. Budget Master and Security Settings have stricter page gates. Search access need not grant evidence access. Department heads can lose group access if the new parent requires vendor permissions.
- Moving mock forms would imply that decisions and uploads persisted. Removing browser-only data without a recovery path could strand user work.
- The old hub link to /app/leave/:id and the missing ESS destinations can break deep links. A static scan cannot verify runtime URLs returned in notifications, DB role overrides or persona-specific outcomes. Keep the later authenticated crawl.
