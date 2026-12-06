# OMS frontend sitemap

Inventory of **111 page routes** and **96 HTTP handler patterns** in the Next.js App Router. Each path links to its source. This describes the current checkout; a workspace may depend on backend availability, permissions or demo data.

## How to read this map

- Bracketed segments are parameters: `[id]` is one segment, `[...path]` matches one or more, and `[[...path]]` also matches the base URL.
- A **redirect** changes the browser URL; an **alias** renders a shared workspace at a second URL. **Feature overviews**, **placeholders** and **demos** should not be read as evidence of a complete production workflow.
- The [request proxy](proxy.ts) matches `/app/*`, `/vendor/*`, `/api/*` and `/login`. It generally checks the session and separates internal and vendor users, but includes explicit bypasses. Page, handler and backend checks can still apply. The route category below is a functional label, not a permissions matrix.
- Tabs, dialogs and query parameters are part of their parent page. API catch-all rows show the frontend route pattern; downstream endpoints are defined separately in the backend.

## Entry points and legacy links

| URL | Type | Function |
| --- | --- | --- |
| [`/`](app/page.tsx) | Public | Landing page. |
| [`/login`](app/login/page.tsx) | Public | Sign in and enter the internal or vendor portal according to the account type. |
| [`/register`](app/register/page.tsx) | Placeholder | Renders a registration placeholder. |
| [`/c/[token]`](app/c/[token]/page.tsx) | Token link | Loads a candidate workspace from a token and presents an inactive-link state when unavailable. |
| [`/users`](app/users/page.tsx) | Redirect | Redirects to /app/administration/users. |
| [`/users/[id]`](app/users/[id]/page.tsx) | Redirect | Redirects to the corresponding internal user detail. |
| [`/users/new`](app/users/new/page.tsx) | Redirect | Redirects to the internal user invitation form. |
| [`/users/vendors`](app/users/vendors/page.tsx) | Redirect | Redirects to the vendor user administration list. |
| [`/users-demo`](app/users-demo/page.tsx) | Redirect | Redirects to the user administration primitives demo. |

## Internal home and personal work

| URL | Type | Function |
| --- | --- | --- |
| [`/app`](app/app/page.tsx) | Alias | Renders the internal dashboard at the portal root. |
| [`/app/dashboard`](app/app/dashboard/page.tsx) | Workspace | Internal operations dashboard with summary metrics and links into work areas. |
| [`/app/user-dashboard`](app/app/user-dashboard/page.tsx) | Workspace | Personal dashboard for the signed-in user. |
| [`/app/profile`](app/app/profile/page.tsx) | Workspace | View account profile details and personal settings. |
| [`/app/my-docs`](app/app/my-docs/page.tsx) | Workspace | Personal document workspace. |
| [`/app/schedule`](app/app/schedule/page.tsx) | Workspace | Schedule and calendar workspace. |
| [`/app/reports`](app/app/reports/page.tsx) | Feature overview | Presents reporting concepts for compliance exports, Emiratisation and spend forecasting. |
| [`/app/procurement`](app/app/procurement/page.tsx) | Feature overview | Presents sourcing, commercial evaluation and contract award concepts. |

## Requisitions, approvals and candidates

| URL | Type | Function |
| --- | --- | --- |
| [`/app/requests`](app/app/requests/page.tsx) | Workspace | Browse and manage resource requests from the internal queue. |
| [`/app/requests/new`](app/app/requests/new/page.tsx) | Workspace | Build a new resource requisition. |
| [`/app/requests/mine`](app/app/requests/mine/page.tsx) | Workspace | View the current user's resource requests. |
| [`/app/requests/mine/new`](app/app/requests/mine/new/page.tsx) | Workspace | Build a new requisition from the personal request area. |
| [`/app/requests/[id]`](app/app/requests/[id]/page.tsx) | Workspace | Inspect a requisition, its lines, status and available workflow actions. |
| [`/app/requests/[id]/documents`](app/app/requests/[id]/documents/page.tsx) | Workspace | View request documents in the context of a requisition. |
| [`/app/requests/[id]/clarifications/[clarificationId]`](app/app/requests/[id]/clarifications/[clarificationId]/page.tsx) | Workspace | Open and respond to a specific clarification on a request. |
| [`/app/requests/[id]/amendments/[amendmentId]`](app/app/requests/[id]/amendments/[amendmentId]/page.tsx) | Workspace | Open a specific budget amendment linked to a requisition. |
| [`/app/approvals`](app/app/approvals/page.tsx) | Workspace | Review approval queues, including the current user's work via the mine tab. |
| [`/app/approvals/[id]`](app/app/approvals/[id]/page.tsx) | Workspace | Open an approval record for detailed review and available decision actions. |
| [`/app/hr-review`](app/app/hr-review/page.tsx) | Redirect | Redirects to /app/approvals?tab=mine. |
| [`/app/hr-review/[requestId]/send-back`](app/app/hr-review/[requestId]/send-back/page.tsx) | Redirect | Redirects to /app/approvals?tab=mine; the old send-back URL no longer opens its own workspace. |
| [`/app/candidates`](app/app/candidates/page.tsx) | Workspace | Review candidates in the internal hiring workspace. |
| [`/app/candidates/interviews/plan/[requestId]`](app/app/candidates/interviews/plan/[requestId]/page.tsx) | Workspace | Plan interviews for candidates associated with the specified request. |
| [`/app/candidates/interviews/evaluate/[requestId]/[candidateRef]`](app/app/candidates/interviews/evaluate/[requestId]/[candidateRef]/page.tsx) | Workspace | Open an interview evaluation for a candidate on a request. |

## Employees, workforce and leave

| URL | Type | Function |
| --- | --- | --- |
| [`/app/employees`](app/app/employees/page.tsx) | Workspace | Browse and filter the employee master directory. |
| [`/app/employees/new`](app/app/employees/new/page.tsx) | Workspace | Create an employee record. |
| [`/app/employees/[employeeId]`](app/app/employees/[employeeId]/page.tsx) | Workspace | View an employee master record and its related details. |
| [`/app/employees/[employeeId]/edit`](app/app/employees/[employeeId]/edit/page.tsx) | Workspace | Load the selected employee into the edit form. |
| [`/app/workforce`](app/app/workforce/page.tsx) | Workspace | Open the internal workforce workspace. |
| [`/app/workforce/onboarding`](app/app/workforce/onboarding/page.tsx) | Workspace | Review and manage internal onboarding cases. |
| [`/app/onboarding`](app/app/onboarding/page.tsx) | Alias | Renders the same internal onboarding workspace as /app/workforce/onboarding. |
| [`/app/leave`](app/app/leave/page.tsx) | Workspace | View leave information and manage leave requests. |
| [`/app/leave/approvals`](app/app/leave/approvals/page.tsx) | Workspace | Review leave requests awaiting approval and take available decisions. |
| [`/app/leave/setup`](app/app/leave/setup/page.tsx) | Workspace | Configure leave policies and plans. |

## Budgets and vendors

| URL | Type | Function |
| --- | --- | --- |
| [`/app/budget`](app/app/budget/page.tsx) | Workspace | Budget control center and entry point for budget workflows. |
| [`/app/budget/dashboard`](app/app/budget/dashboard/page.tsx) | Workspace | Review budget totals, allocations, commitments, availability and pending items. |
| [`/app/budget/dept-budget`](app/app/budget/dept-budget/page.tsx) | Workspace | Review departmental budgets and allocation or commitment totals. |
| [`/app/budget/master`](app/app/budget/master/page.tsx) | Workspace | Manage budget master configuration and funding lines, subject to the page access check. |
| [`/app/budget/transactions`](app/app/budget/transactions/page.tsx) | Workspace | Browse budget transactions with organization and department filters. |
| [`/app/vendors`](app/app/vendors/page.tsx) | Workspace | Browse the internal vendor directory. |
| [`/app/vendors/new`](app/app/vendors/new/page.tsx) | Workspace | Add a vendor record. |
| [`/app/vendors/[vendorId]`](app/app/vendors/[vendorId]/page.tsx) | Workspace | Inspect the selected vendor's details. |

## Administration and settings

| URL | Type | Function |
| --- | --- | --- |
| [`/app/administration/users`](app/app/administration/users/page.tsx) | Workspace | List internal and vendor accounts, with account status and role summaries. |
| [`/app/administration/users/[id]`](app/app/administration/users/[id]/page.tsx) | Workspace | View an account, its activity and access settings. |
| [`/app/administration/users/new`](app/app/administration/users/new/page.tsx) | Workspace | Invite an internal user with identity, organization and initial role details. |
| [`/app/administration/users/import`](app/app/administration/users/import/page.tsx) | Workspace | Import users through the template, validation and commit flow. |
| [`/app/administration/users/vendors`](app/app/administration/users/vendors/page.tsx) | Workspace | Manage vendor user accounts and deactivate accounts individually or by vendor. |
| [`/app/administration/users2`](app/app/administration/users2/page.tsx) | Redirect | Redirects to the main users list, carrying its query string. |
| [`/app/administration/users2/[id]`](app/app/administration/users2/[id]/page.tsx) | Redirect | Redirects to the corresponding main user detail. |
| [`/app/administration/users2/new`](app/app/administration/users2/new/page.tsx) | Alternate UI | Alternate invitation form for internal users. |
| [`/app/administration/users2/import`](app/app/administration/users2/import/page.tsx) | Alternate UI | Alternate bulk import workflow. |
| [`/app/administration/users2/vendors`](app/app/administration/users2/vendors/page.tsx) | Alternate UI | Alternate vendor account list and management UI. |
| [`/app/administration/roles`](app/app/administration/roles/page.tsx) | Feature overview | Role administration overview covering permissions, delegation and directory role mapping. |
| [`/app/administration/security-dashboard`](app/app/administration/security-dashboard/page.tsx) | Workspace | Monitor sessions, login failures, locks and security events; terminate sessions where allowed. |
| [`/app/administration/security/settings`](app/app/administration/security/settings/page.tsx) | Workspace | Manage security policy and session controls behind page-level authorization checks. |
| [`/app/administration/settings`](app/app/administration/settings/page.tsx) | Feature overview | System settings overview covering notification routing, fiscal periods and retention policies. |
| [`/app/administration/master-data/organization`](app/app/administration/master-data/organization/page.tsx) | Workspace | Browse and manage the organization hierarchy, including grouped views. |
| [`/app/administration/master-data/organization/[id]`](app/app/administration/master-data/organization/[id]/page.tsx) | Workspace | Inspect a specific organization unit and its relationships. |
| [`/app/administration/master-data/business-units`](app/app/administration/master-data/business-units/page.tsx) | Redirect | Redirects to the grouped organization view with type=2. |
| [`/app/administration/master-data/departments`](app/app/administration/master-data/departments/page.tsx) | Redirect | Redirects to the grouped organization view with type=3. |
| [`/app/administration/master-data/sections`](app/app/administration/master-data/sections/page.tsx) | Redirect | Redirects to the grouped organization view with type=4. |
| [`/app/administration/master-data/salary-grade`](app/app/administration/master-data/salary-grade/page.tsx) | Workspace | Browse and manage salary grade configuration. |
| [`/app/administration/master-data/salary-grade/create`](app/app/administration/master-data/salary-grade/create/page.tsx) | Workspace | Open the form to create a salary grade. |
| [`/app/administration/master-data/sg-masters`](app/app/administration/master-data/sg-masters/page.tsx) | Workspace | Manage supporting salary grade master data. |
| [`/app/settings`](app/app/settings/page.tsx) | Redirect | Redirects to /app/settings/approvals. |
| [`/app/settings/approvals`](app/app/settings/approvals/page.tsx) | Workspace | Configure approval workflows. |
| [`/app/settings/document-types`](app/app/settings/document-types/page.tsx) | Workspace | Manage document types for workforce records. |
| [`/app/settings/requisitions`](app/app/settings/requisitions/page.tsx) | Workspace | Configure requisition settings, including prompts. |

## Vendor portal

| URL | Type | Function |
| --- | --- | --- |
| [`/vendor`](app/vendor/page.tsx) | Workspace | Vendor dashboard and portal entry point. |
| [`/vendor/requisitions`](app/vendor/requisitions/page.tsx) | Workspace | Browse requisitions available to the vendor. |
| [`/vendor/requisitions/[id]`](app/vendor/requisitions/[id]/page.tsx) | Workspace | View a requisition in vendor context. |
| [`/vendor/submissions`](app/vendor/submissions/page.tsx) | Workspace | Open the candidate submission workspace. |
| [`/vendor/submissions/history`](app/vendor/submissions/history/page.tsx) | Workspace | Review past candidate submissions and their statuses. |
| [`/vendor/submissions/[id]/interview`](app/vendor/submissions/[id]/interview/page.tsx) | Workspace | Review and respond to an interview for the specified submission. |
| [`/vendor/onboarding`](app/vendor/onboarding/page.tsx) | Workspace | Review onboarding cases assigned to the vendor. |
| [`/vendor/onboarding/[onboardingId]/documents`](app/vendor/onboarding/[onboardingId]/documents/page.tsx) | Workspace | Manage documents requested for a specific onboarding case. |
| [`/vendor/documents`](app/vendor/documents/page.tsx) | Workspace | Open the vendor documents workspace. |
| [`/vendor/contracts`](app/vendor/contracts/page.tsx) | Workspace | View contracts in the vendor portal. |
| [`/vendor/rates`](app/vendor/rates/page.tsx) | Workspace | View vendor rate cards. |
| [`/vendor/profile`](app/vendor/profile/page.tsx) | Workspace | View vendor profile information. |
| [`/vendor/support`](app/vendor/support/page.tsx) | Workspace | Open vendor support information. |

## Demos and design previews

| URL | Type | Function |
| --- | --- | --- |
| [`/design-system`](app/design-system/page.tsx) | Demo | Browse the design system showcase. |
| [`/design-system/requisition-kit`](app/design-system/requisition-kit/page.tsx) | Demo | Preview themed requisition UI components. |
| [`/resource-requests/kit`](app/resource-requests/kit/page.tsx) | Demo | Preview resource request layouts and interaction primitives. |
| [`/app/dashboard-demo`](app/app/dashboard-demo/page.tsx) | Demo | Preview dashboard component primitives. |
| [`/app/test-detail`](app/app/test-detail/page.tsx) | Demo | Exercise the detail screen harness. |
| [`/app/budget/primitives-demo`](app/app/budget/primitives-demo/page.tsx) | Demo | Preview budget currency formatting and budget components. |
| [`/app/administration/master-data/breadcrumb-demo`](app/app/administration/master-data/breadcrumb-demo/page.tsx) | Demo | Preview organization breadcrumbs. |
| [`/app/administration/master-data/org-primitives-demo`](app/app/administration/master-data/org-primitives-demo/page.tsx) | Demo | Preview organization UI components. |
| [`/app/administration/users/primitives-demo`](app/app/administration/users/primitives-demo/page.tsx) | Demo | Preview user administration components. |
| [`/app/administration/users2/primitives-demo`](app/app/administration/users2/primitives-demo/page.tsx) | Demo | Preview the alternate user administration UI. |
| [`/app/dev/band-b`](app/app/dev/band-b/page.tsx) | Demo | Inspect Band B chart refinements. |
| [`/app/dev/chart-tokens`](app/app/dev/chart-tokens/page.tsx) | Demo | Verify chart styling tokens. |
| [`/app/dev/clarifications`](app/app/dev/clarifications/page.tsx) | Demo | Exercise the requisition clarification UI with demo states. |
| [`/app/dev/form-kit`](app/app/dev/form-kit/page.tsx) | Demo | Preview reusable form components. |
| [`/app/dev/hr-send-back`](app/app/dev/hr-send-back/page.tsx) | Demo | Exercise HR send-back UI states. |
| [`/app/dev/interview-planning`](app/app/dev/interview-planning/page.tsx) | Demo | Exercise interview planning interactions. |
| [`/app/dev/interview-tokens`](app/app/dev/interview-tokens/page.tsx) | Demo | Check interview tokens, contrast and dark mode. |
| [`/app/dev/kpi-tiles`](app/app/dev/kpi-tiles/page.tsx) | Demo | Verify KPI tile variants. |
| [`/app/dev/rasikh-tokens`](app/app/dev/rasikh-tokens/page.tsx) | Demo | Check palette migration and contrast. |
| [`/app/dev/vendor-documents`](app/app/dev/vendor-documents/page.tsx) | Demo | Exercise editable and read-only vendor document states. |
| [`/app/dev/visual-coverage-primitives`](app/app/dev/visual-coverage-primitives/page.tsx) | Demo | Preview shared visual components for application workspaces. |
| [`/app/dev/visual-language`](app/app/dev/visual-language/page.tsx) | Demo | Preview dashboard visual language and primitives. |

## HTTP handlers

These are the methods explicitly exported by the frontend. Most handlers forward requests to the OMS backend; some handle session cookies, streaming, demo data or request adaptation locally.

### `/api/approval`

| URL | Methods | Function |
| --- | --- | --- |
| [`/api/approval/[...path]`](app/api/approval/[...path]/route.ts) | GET, POST, PATCH, PUT, DELETE | Forward approval workflow and settings requests. |

### `/api/auth`

| URL | Methods | Function |
| --- | --- | --- |
| [`/api/auth/login`](app/api/auth/login/route.ts) | POST | Sign in and establish the session. |
| [`/api/auth/logout`](app/api/auth/logout/route.ts) | POST, GET | End the session and clear authentication cookies. |
| [`/api/auth/refresh`](app/api/auth/refresh/route.ts) | POST | Refresh authentication tokens. |
| [`/api/auth/sessions/[id]`](app/api/auth/sessions/[id]/route.ts) | DELETE | Revoke a selected session. |
| [`/api/auth/sessions/revoke-all`](app/api/auth/sessions/revoke-all/route.ts) | POST | Revoke all sessions for the signed-in account. |
| [`/api/auth/sessions`](app/api/auth/sessions/route.ts) | GET | List sessions for the signed-in account. |

### `/api/authorization`

| URL | Methods | Function |
| --- | --- | --- |
| [`/api/authorization/credentials/change-password`](app/api/authorization/credentials/change-password/route.ts) | POST | Change the current account password. |
| [`/api/authorization/delegations/[id]`](app/api/authorization/delegations/[id]/route.ts) | PATCH, DELETE | Update or remove the selected delegations. |
| [`/api/authorization/invitations/accept`](app/api/authorization/invitations/accept/route.ts) | POST | Accept a user invitation. |
| [`/api/authorization/invitations/validate`](app/api/authorization/invitations/validate/route.ts) | GET | Validate a user invitation token. |
| [`/api/authorization/me/delegations`](app/api/authorization/me/delegations/route.ts) | GET | List delegations for the signed-in user. |
| [`/api/authorization/roles`](app/api/authorization/roles/route.ts) | GET | List roles. |
| [`/api/authorization/users/[id]/deactivate`](app/api/authorization/users/[id]/deactivate/route.ts) | POST | Deactivate the account. |
| [`/api/authorization/users/[id]/delegations`](app/api/authorization/users/[id]/delegations/route.ts) | GET, POST | List or create or assign delegations. |
| [`/api/authorization/users/[id]/effective-permissions`](app/api/authorization/users/[id]/effective-permissions/route.ts) | GET | Read the user’s effective permissions. |
| [`/api/authorization/users/[id]/force-password`](app/api/authorization/users/[id]/force-password/route.ts) | POST | Force a password change for the user. |
| [`/api/authorization/users/[id]/invite`](app/api/authorization/users/[id]/invite/route.ts) | POST | Send an invitation for the user. |
| [`/api/authorization/users/[id]/overrides/[overrideId]`](app/api/authorization/users/[id]/overrides/[overrideId]/route.ts) | DELETE | Remove the selected permission overrides. |
| [`/api/authorization/users/[id]/overrides`](app/api/authorization/users/[id]/overrides/route.ts) | GET, POST | List or create or assign permission overrides. |
| [`/api/authorization/users/[id]/reactivate`](app/api/authorization/users/[id]/reactivate/route.ts) | POST | Reactivate the account. |
| [`/api/authorization/users/[id]/reset-password`](app/api/authorization/users/[id]/reset-password/route.ts) | POST | Initiate a password reset for the user. |
| [`/api/authorization/users/[id]/roles/[roleId]`](app/api/authorization/users/[id]/roles/[roleId]/route.ts) | DELETE | Remove the selected roles. |
| [`/api/authorization/users/[id]/roles`](app/api/authorization/users/[id]/roles/route.ts) | GET, POST | List or create or assign roles. |
| [`/api/authorization/users/[id]`](app/api/authorization/users/[id]/route.ts) | GET, PATCH, DELETE | Read, update or remove the selected user accounts. |
| [`/api/authorization/users/[id]/scopes/[scopeId]`](app/api/authorization/users/[id]/scopes/[scopeId]/route.ts) | DELETE | Remove the selected organization scopes. |
| [`/api/authorization/users/[id]/scopes`](app/api/authorization/users/[id]/scopes/route.ts) | GET, POST | List or create or assign organization scopes. |
| [`/api/authorization/users/[id]/unlock`](app/api/authorization/users/[id]/unlock/route.ts) | POST | Unlock the user account. |
| [`/api/authorization/users/import/commit`](app/api/authorization/users/import/commit/route.ts) | POST | Commit a validated bulk import. |
| [`/api/authorization/users/import/template`](app/api/authorization/users/import/template/route.ts) | GET | Download the bulk import template. |
| [`/api/authorization/users/import/validate`](app/api/authorization/users/import/validate/route.ts) | POST | Validate uploaded users before import. |
| [`/api/authorization/users`](app/api/authorization/users/route.ts) | GET, POST | List or create or assign user accounts. |
| [`/api/authorization/users/scopes/preview-coverage`](app/api/authorization/users/scopes/preview-coverage/route.ts) | GET | Preview which organization units a user scope covers. |
| [`/api/authorization/vendor-users/[id]/deactivate`](app/api/authorization/vendor-users/[id]/deactivate/route.ts) | POST | Deactivate the account. |
| [`/api/authorization/vendor-users/[id]`](app/api/authorization/vendor-users/[id]/route.ts) | GET, PATCH | Read or update the selected vendor accounts. |
| [`/api/authorization/vendor-users`](app/api/authorization/vendor-users/route.ts) | GET, POST | List or create or assign vendor accounts. |
| [`/api/authorization/vendor-users/vendors/[vendorId]/deactivate`](app/api/authorization/vendor-users/vendors/[vendorId]/deactivate/route.ts) | POST | Deactivate accounts belonging to a vendor. |

### `/api/demo`

| URL | Methods | Function |
| --- | --- | --- |
| [`/api/demo/set-persona`](app/api/demo/set-persona/route.ts) | POST | Set a demo persona for subsequent requests. |

### `/api/internal`

| URL | Methods | Function |
| --- | --- | --- |
| [`/api/internal/jobs/retention`](app/api/internal/jobs/retention/route.ts) | POST | Trigger the retention job. |
| [`/api/internal/security/charts/failed-logins`](app/api/internal/security/charts/failed-logins/route.ts) | GET | Read chart data for failed logins. |
| [`/api/internal/security/charts/locked-accounts`](app/api/internal/security/charts/locked-accounts/route.ts) | GET | Read chart data for locked accounts. |
| [`/api/internal/security/charts/login-trend`](app/api/internal/security/charts/login-trend/route.ts) | GET | Read chart data for login trend. |
| [`/api/internal/security/charts/replay-events`](app/api/internal/security/charts/replay-events/route.ts) | GET | Read chart data for replay events. |
| [`/api/internal/security/charts/security-events-by-type`](app/api/internal/security/charts/security-events-by-type/route.ts) | GET | Read chart data for security events by type. |
| [`/api/internal/security/charts/sessions-by-device`](app/api/internal/security/charts/sessions-by-device/route.ts) | GET | Read chart data for sessions by device. |
| [`/api/internal/security/charts/sessions-by-role`](app/api/internal/security/charts/sessions-by-role/route.ts) | GET | Read chart data for sessions by role. |
| [`/api/internal/security/charts/sessions-created-per-day`](app/api/internal/security/charts/sessions-created-per-day/route.ts) | GET | Read chart data for sessions created per day. |
| [`/api/internal/security/dashboard`](app/api/internal/security/dashboard/route.ts) | GET | Read security dashboard data. |
| [`/api/internal/security/events`](app/api/internal/security/events/route.ts) | GET | Read security events data. |
| [`/api/internal/security/failed-logins`](app/api/internal/security/failed-logins/route.ts) | GET | Read security failed logins data. |
| [`/api/internal/security/sessions/revoke-all`](app/api/internal/security/sessions/revoke-all/route.ts) | POST | Read security revoke all data. |
| [`/api/internal/security/settings`](app/api/internal/security/settings/route.ts) | GET, PUT | Read or update security settings. |
| [`/api/internal/security/settings/users/[userId]/logout-all`](app/api/internal/security/settings/users/[userId]/logout-all/route.ts) | POST | Force logout for the selected user. |
| [`/api/internal/security/settings/users/[userId]/sessions/[sessionId]`](app/api/internal/security/settings/users/[userId]/sessions/[sessionId]/route.ts) | DELETE | Terminate the selected user session. |
| [`/api/internal/security/settings/users/[userId]/sessions`](app/api/internal/security/settings/users/[userId]/sessions/route.ts) | GET | List sessions for the selected user. |
| [`/api/internal/security/stream`](app/api/internal/security/stream/route.ts) | GET | Stream security updates using server-sent events. |
| [`/api/internal/security/summary`](app/api/internal/security/summary/route.ts) | GET | Read security summary data. |
| [`/api/internal/security/user-summary`](app/api/internal/security/user-summary/route.ts) | GET | Read security user summary data. |

### `/api/leave`

| URL | Methods | Function |
| --- | --- | --- |
| [`/api/leave/[...path]`](app/api/leave/[...path]/route.ts) | GET, POST, PATCH, DELETE | Dispatch leave requests, approvals and setup calls to the appropriate service. |

### `/api/notifications`

| URL | Methods | Function |
| --- | --- | --- |
| [`/api/notifications/[...path]`](app/api/notifications/[...path]/route.ts) | GET, POST, PATCH, PUT, DELETE | Forward notification subresource operations. |
| [`/api/notifications`](app/api/notifications/route.ts) | GET, POST | List or create notifications. |

### `/api/organization`

| URL | Methods | Function |
| --- | --- | --- |
| [`/api/organization/managers/[managerId]`](app/api/organization/managers/[managerId]/route.ts) | PATCH, DELETE | Update or remove a manager assignment. |
| [`/api/organization/me/visible-units`](app/api/organization/me/visible-units/route.ts) | GET | List units visible to the signed-in user. |
| [`/api/organization/unit-types/[id]/allowed-parents`](app/api/organization/unit-types/[id]/allowed-parents/route.ts) | GET | List allowed parent types. |
| [`/api/organization/unit-types`](app/api/organization/unit-types/route.ts) | GET | List organization unit types. |
| [`/api/organization/units/[id]/activate`](app/api/organization/units/[id]/activate/route.ts) | POST | Activate the unit. |
| [`/api/organization/units/[id]/ancestors`](app/api/organization/units/[id]/ancestors/route.ts) | GET | List ancestor units. |
| [`/api/organization/units/[id]/approval-chain`](app/api/organization/units/[id]/approval-chain/route.ts) | GET | List the unit approval chain. |
| [`/api/organization/units/[id]/budget-owner`](app/api/organization/units/[id]/budget-owner/route.ts) | GET | List the unit budget owner. |
| [`/api/organization/units/[id]/change-log`](app/api/organization/units/[id]/change-log/route.ts) | GET | List unit change history. |
| [`/api/organization/units/[id]/children`](app/api/organization/units/[id]/children/route.ts) | GET | List direct child units. |
| [`/api/organization/units/[id]/deactivate`](app/api/organization/units/[id]/deactivate/route.ts) | POST | Deactivate the account. |
| [`/api/organization/units/[id]/descendants`](app/api/organization/units/[id]/descendants/route.ts) | GET | List descendant units. |
| [`/api/organization/units/[id]/managers/current`](app/api/organization/units/[id]/managers/current/route.ts) | GET | Read current manager assignments for the unit. |
| [`/api/organization/units/[id]/managers`](app/api/organization/units/[id]/managers/route.ts) | GET, POST | List or create or assign unit manager assignments. |
| [`/api/organization/units/[id]/members`](app/api/organization/units/[id]/members/route.ts) | GET | List unit members. |
| [`/api/organization/units/[id]/move`](app/api/organization/units/[id]/move/route.ts) | POST | Move a unit to a new position in the hierarchy. |
| [`/api/organization/units/[id]`](app/api/organization/units/[id]/route.ts) | GET, PATCH, DELETE | Read, update or remove the selected organization units. |
| [`/api/organization/units/export`](app/api/organization/units/export/route.ts) | GET | Export organization units. |
| [`/api/organization/units`](app/api/organization/units/route.ts) | GET, POST | List or create or assign organization units. |
| [`/api/organization/units/tree`](app/api/organization/units/tree/route.ts) | GET | Read the organization hierarchy as a tree. |
| [`/api/organization/users/[userId]/managed-units`](app/api/organization/users/[userId]/managed-units/route.ts) | GET | List units managed by the user. |

### `/api/requisition`

| URL | Methods | Function |
| --- | --- | --- |
| [`/api/requisition/[...path]`](app/api/requisition/[...path]/route.ts) | GET, POST, PATCH, PUT, DELETE | Forward requisition workflow requests, including request subresources. |

### `/api/salary-grade`

| URL | Methods | Function |
| --- | --- | --- |
| [`/api/salary-grade/[...path]`](app/api/salary-grade/[...path]/route.ts) | GET, POST, PATCH, DELETE | Forward salary grade and related master data calls. |

### `/api/v1`

| URL | Methods | Function |
| --- | --- | --- |
| [`/api/v1/budget-categories/[id]`](app/api/v1/budget-categories/[id]/route.ts) | GET, PATCH, DELETE | Read, update or remove the selected budget categories. |
| [`/api/v1/budget-categories`](app/api/v1/budget-categories/route.ts) | GET, POST, PATCH | List, create or assign or update budget categories. |
| [`/api/v1/budget-lines/[id]`](app/api/v1/budget-lines/[id]/route.ts) | GET, PATCH, PUT, DELETE | Read, update or remove the selected budget lines. |
| [`/api/v1/budget-lines`](app/api/v1/budget-lines/route.ts) | GET, POST | List or create or assign budget lines. |
| [`/api/v1/budget-periods/[id]`](app/api/v1/budget-periods/[id]/route.ts) | GET, PATCH, DELETE | Read, update or remove the selected budget periods. |
| [`/api/v1/budget-periods`](app/api/v1/budget-periods/route.ts) | GET, POST, PATCH | List, create or assign or update budget periods. |
| [`/api/v1/candidate-portal/[token]`](app/api/v1/candidate-portal/[token]/route.ts) | GET | Read candidate portal data for an access token. |
| [`/api/v1/fiscal-years/[id]`](app/api/v1/fiscal-years/[id]/route.ts) | GET, PATCH, DELETE | Read, update or remove the selected fiscal years. |
| [`/api/v1/fiscal-years`](app/api/v1/fiscal-years/route.ts) | GET, POST, PATCH | List, create or assign or update fiscal years. |

### `/api/workforce`

| URL | Methods | Function |
| --- | --- | --- |
| [`/api/workforce/document-types/[[...path]]`](app/api/workforce/document-types/[[...path]]/route.ts) | GET, POST, PUT, DELETE | Forward workforce document type operations. |
| [`/api/workforce/employee-files/[[...path]]`](app/api/workforce/employee-files/[[...path]]/route.ts) | GET, POST, PUT, DELETE | Forward employee file operations. |
| [`/api/workforce/employees/[[...path]]`](app/api/workforce/employees/[[...path]]/route.ts) | GET, POST, PUT, DELETE | Forward employee records and subresource requests. |
