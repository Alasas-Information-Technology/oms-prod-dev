# IA8: approved for IA9 (18 Dec 2026)

Approved by DIEZ on 18 Dec 2026, from `docs/reports/IA8-report.md` section 3. IA9 applies exactly these rows. Anything not listed keeps today's rule.

## Rule for every converted row

The menu entry, tab or card shows when the person holds **the permission set its API accepts**, as IA8 listed it, and nothing else: no role names. Server-side ownership, record scope and assignment checks stay as they are. Read and change permissions stay separate.

**Spellings:** the menu accepts the same set as the API guard. Where both spellings exist, the preferred one is `REQUISITION_CREATE`, `REQUISITION_VIEW_OWN`, `REQUISITION_VIEW_SCOPE`, `REQUISITION_VIEW_ALL`, `EMPLOYEE_VIEW`, `USER.VIEW`. The other spelling, and the legacy `REQUEST.*` codes, stay accepted only where the API guard still accepts them. Scope, own and all are never merged.

## Converted now

| Area | Shows when the person holds |
| :--- | :--- |
| Approvals (and its filters) | `APPROVAL_VIEW_OWN` or `APPROVAL_VIEW_ALL`; also anyone with an attendance correction assigned to them |
| Requests (list) | What `requisition-view.guard.ts` accepts (own, scope, all, approval own/all, `SOURCING_VIEW_ALL`, `SECURITY.ADMIN`, administrator) |
| New request (shortcut and page) | `REQUISITION_CREATE` |
| Selection: Search CVs / Fairness | `SELECTION_TALENT_SEARCH` / `FAIRNESS_REPORT_VIEW` |
| Sourcing | `SOURCING_VIEW_ALL` |
| Employees | `EMPLOYEE_VIEW` or `EMPLOYEE_VIEW_ALL`; New employee `EMPLOYEE_CREATE`; the record's tabs keep their own permissions |
| Vendors: Documents to review / Department groups | `VENDOR_DOCUMENT_REVIEW` / the department groups read succeeds (`DEPARTMENT_VENDORS_MANAGE` or head of the unit) |
| Settings: Approvals | `APPROVAL_DESIGN_VIEW` |
| Settings: Requisitions | `REQUISITION_SETTINGS_VIEW` (Finance and HR specialist get it through `ia-01-self-service-permissions.sql`) |
| Settings: Sourcing | `SOURCING_VIEW_ALL` or `SOURCING_SETTINGS_MANAGE` |
| Settings: Document types (Employee / Company / Person) | `EMPLOYEE_DOCUMENT_TYPE_MANAGE` or `EMPLOYEE_FILES_ADMIN` / `VENDOR_DOCUMENT_REQUIREMENTS_MANAGE` |
| Settings home | At least one of its cards is visible |
| Administration: Organization | `ORG.VIEW` |
| Administration: Users (Internal / Vendor) | `USER.VIEW` / `VENDORUSER.MANAGE` |
| Administration: Security (Activity / Settings / Identity health) | The panel permissions IA8 named (`SECURITY.DASHBOARD.VIEW`, `SECURITY.EVENTS.VIEW`, `SECURITY.SESSIONS.VIEW`, `SECURITY.FAILED_LOGINS.VIEW`) / `SECURITY.ADMIN` / `IDENTITY_INTEGRITY_VIEW` |
| My space | A linked employee **and** `SELF_PROFILE_VIEW` (granted to EMPLOYEE by the SQL file). Each tab keeps its own permission |

The pure-system-administrator exclusion is removed; the backend's administrator wildcard stays.

## Expected changes per role (accepted)

| Role | Appears | Disappears |
| :--- | :--- | :--- |
| HOD, HR, HR_SPECIALIST, LINE_MANAGER, SECTION_HEAD | Employees | — |
| REQUESTOR | Approvals | — |
| PROCUREMENT | Requests | — |
| SYSTEM_ADMIN | Requests, Approvals, Employees, New request | — |
| FINANCE, HR_SPECIALIST | — | Nothing: they keep Requisition settings through the new grant |
| EMPLOYEE (linked) | My space | — |

## Held: today's rule stays until the back-end check is settled

| Area | Why held |
| :--- | :--- |
| Work reports | Needs the team relationship; no common API permission yet |
| Settings: job families, profiles, certifications (KSCR) | The back end still checks roles there |
| Settings: Budget setup | Super administrator only; no matching API permission |
| Settings: Leave setup | Its read permission is missing in this build |
| Administration: Grades and salaries | Only some resource permissions exist |
| Home role views | Chosen by role by design (D12) |
