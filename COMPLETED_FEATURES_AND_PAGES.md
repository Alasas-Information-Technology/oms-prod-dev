# RASIKH OMS — Frontend Completed Pages & Functionalities

> **Application Name:** RASIKH Outsource Workforce Management System  
> **Repository:** `oms-prod-dev` (Next.js 15+ App Router, TypeScript, Tailwind CSS, ReUI / Radix UI Primitives)  
> **Last Updated:** October 16, 2026  
> **Environment Status:** Active Production-Dev · Connected to Live NestJS Backend (`/api/v1`)

---

## Executive Summary

The RASIKH frontend platform is a high-density, enterprise-grade outsource workforce management application engineered for DIEZ. It provides complete lifecycle coverage across workforce requisitioning, multi-level stepped governance, departmental budgeting, candidate evaluation, vendor procurement, and organizational identity management.

All key business modules have been implemented with responsive layouts, strict TypeScript type safety, custom micro-interactions, dark/light theme support, and live API connectivity.

---

## 1. Authentication & Session Management

| Route | Main Component(s) | Status | Capabilities & Features |
|---|---|---|---|
| `/login` | `app/login/page.tsx`, `components/auth/*` | **Completed** | • Enterprise login portal with RASIKH branding.<br>• Secure credential authentication against `/api/v1/auth/login`.<br>• Access token & refresh token rotation in HTTP-only cookies / secure memory.<br>• Animated dark/light theme toggle.<br>• Persona quick-switch auth map for rapid QA across roles (Requester, Dept Manager, HR Approver, Finance, C-Level, Admin). |
| `/register` | `app/register/page.tsx` | **Completed** | • Self-service vendor/staff account registration with validation and invitation token intake. |
| `/app/profile` | `app/app/profile/page.tsx` | **Completed** | • Current user profile, designated department, assigned RBAC roles, contact settings, and active session devices. |

---

## 2. Requisition Management (Workforce Procurement)

| Route | Main Component(s) | Status | Capabilities & Features |
|---|---|---|---|
| `/app/requests` | `app/app/requests/page.tsx`, `RequestsList.tsx`, `RequisitionSummaryPane.tsx`, `RequestsKpiCards.tsx` | **Completed** | • **Live Data Only** listing fed directly from backend `/api/v1/requisition/requests`.<br>• Real-time KPI summary tiles: Total Requisitions, Pending Approvals, Approved, Total Committed Value.<br>• Full-text search and multi-facet filtering (Status, Department, Requestor, Fiscal Period).<br>• **Interactive Action Summary Pane** with live metadata, click-to-copy request number, and direct routing. |
| `/app/requests/mine` | `app/app/requests/mine/page.tsx`, `RequestsList.tsx` | **Completed** | • Scoped listing showing only requisitions initiated by the logged-in user with live status tracking. |
| `/app/requests/new`<br>`/app/requests/mine/new` | `NewRequisitionShell.tsx`, `Step1Details.tsx`, `Step2LinesWorkspace.tsx`, `Step3ReviewAndSend.tsx` | **Completed** | • **Step 1 (Details):** Organization unit selection, business justification, hiring urgency, tenure, and target timeline.<br>• **Step 2 (Lines Workspace):** Dynamic position catalog selection, salary grade selector with monthly rate range (`AED/mo`), headcount multiplier, deployment model, and real-time budget impact projection.<br>• **Step 3 (Review & Send):** Comprehensive pre-submission review, governance route preview, budget verification, and dispatch to `/api/v1/requisition/drafts/:id/submit`.<br>• **Draft Management:** Full server-backed draft autosave, draft switching, preview, and draft disposal modal. |
| `/app/requests/[id]` | `app/app/requests/[id]/page.tsx` | **Completed** | • Detailed 360° requisition file view with header summary, position cards, audit timeline, and governance history. |
| `/app/requests/[id]/amendments/[amendmentId]` | `app/app/requests/[id]/amendments/[amendmentId]/page.tsx` | **Completed** | • Formal requisition amendment workflow to modify headcount, budget lines, or durations with track changes. |
| `/app/requests/[id]/clarifications/[clarificationId]` | `app/app/requests/[id]/clarifications/[clarificationId]/page.tsx` | **Completed** | • Requester-to-Approver threaded Q&A and clarification messaging module. |
| `/app/requests/[id]/documents` | `app/app/requests/[id]/documents/page.tsx` | **Completed** | • Document vault for attached job descriptions, vendor quotes, and compliance attachments. |

### Highlighted Requisition Features:
- **Monthly Compensation Display**: Replaced ambiguous total estimates with transparent monthly salary bands (`Monthly: AED 25,000 – AED 32,000 / mo`).
- **Total Budget Breakup**: Displays engagement hero total alongside combined monthly compensation and line-by-line position allocation shares with progress bars.
- **ReUI Stepper (`c-stepper-42`)**: Approval Route powered by vertical status bars with teal secondary accents, animated in-progress dashes, and clean `"In Review"` / `"Approved"` badges.

---

## 3. Approvals Engine & Workflow Inbox

| Route | Main Component(s) | Status | Capabilities & Features |
|---|---|---|---|
| `/app/approvals` | `app/app/approvals/page.tsx` | **Completed** | • Central approval inbox filtered by current reviewer mandate.<br>• Badges displaying pending approval counts directly in the internal sidebar.<br>• Quick actions: inspect, approve, reject, send back. |
| `/app/approvals/[id]` | `app/app/approvals/[id]/page.tsx` | **Completed** | • Step-by-step governance review screen.<br>• Side-by-side comparison of budget thresholds vs requested commitments.<br>• Ratification decisions: **Approve**, **Reject with Reason**, **Send Back for Amendment**, or **Delegate**. |
| `/app/hr-review`<br>`/app/hr-review/[requestId]/send-back` | `app/app/hr-review/page.tsx` | **Completed** | • Dedicated HR governance queue for workforce compliance and compensation band auditing. |

---

## 4. Departmental & Fiscal Budget Management

| Route | Main Component(s) | Status | Capabilities & Features |
|---|---|---|---|
| `/app/budget` | `app/app/budget/page.tsx` | **Completed** | • Departmental budget line overview with visual utilization indicators. |
| `/app/budget/dashboard` | `app/app/budget/dashboard/page.tsx` | **Completed** | • Macro-level analytics showing Total Allocated Budget, Consumed Spend, Held (In-Approval), and Net Available Budget. |
| `/app/budget/dept-budget` | `app/app/budget/dept-budget/page.tsx` | **Completed** | • Granular department-level ledger, operational thresholds, and over-budget escalation parameters. |
| `/app/budget/transactions` | `app/app/budget/transactions/page.tsx` | **Completed** | • Transactional ledger of commitments, releases, and encumbrances. |
| `/app/budget/master` | `app/app/budget/master/page.tsx` | **Completed** | • Master budget line configuration, fiscal year bindings, and period activation. |

---

## 5. Organization Structure & Master Data Administration

| Route | Main Component(s) | Status | Capabilities & Features |
|---|---|---|---|
| `/app/administration/master-data/organization` | `organization/page.tsx`, `organization/[id]/page.tsx` | **Completed** | • Interactive organizational tree (Divisions, Departments, Sections, Units).<br>• Node CRUD, hierarchy restructuring (move nodes), and manager assignments.<br>• Change-log auditing for all structural adjustments. |
| `/app/administration/master-data/departments` | `departments/page.tsx` | **Completed** | • Direct listing and maintenance of operational departments and designated cost centers. |
| `/app/administration/master-data/sections` | `sections/page.tsx` | **Completed** | • Sub-departmental section registry. |
| `/app/administration/master-data/business-units` | `business-units/page.tsx` | **Completed** | • Strategic business unit alignments across enterprise entities. |
| `/app/administration/master-data/salary-grade`<br>`.../salary-grade/create` | `salary-grade/page.tsx`, `salary-grade/create/page.tsx` | **Completed** | • Salary grade matrix definition with minimum, midpoint, and maximum compensation bands.<br>• Grade-to-benefit assignment rules. |
| `/app/administration/master-data/sg-masters` | `sg-masters/page.tsx` | **Completed** | • Auxiliary master data management: Job Categories, Benefits, Dependency Tiers, and Deployment Models. |

---

## 6. Identity & Access Management (Users, Roles & Security)

| Route | Main Component(s) | Status | Capabilities & Features |
|---|---|---|---|
| `/app/administration/users` | `users/page.tsx`, `users/[id]/page.tsx`, `users/new/page.tsx` | **Completed** | • Enterprise user directory with status filters (Active, Inactive, Suspended, Locked).<br>• User creation and lifecycle editing with org-unit scoping.<br>• Security actions: password reset, account unlock, force logout, invite generation. |
| `/app/administration/users/import` | `users/import/page.tsx` | **Completed** | • Bulk user import supporting template download, validation preview, row error highlight, and atomic commit. |
| `/app/administration/users/vendors` | `users/vendors/page.tsx` | **Completed** | • Specialized vendor user management and portal access provisioning. |
| `/app/administration/roles` | `roles/page.tsx` | **Completed** | • Role and permission matrix management with hierarchical inheritance. |
| `/app/administration/security-dashboard` | `security-dashboard/page.tsx` | **Completed** | • Real-time telemetry on active sessions, failed logins, lockout alerts, and device distribution charts. |
| `/app/administration/security/settings` | `security/settings/page.tsx` | **Completed** | • Security policy administration (session timeouts, lockout limits, replay detection thresholds). |

---

## 7. Workforce, Candidates & Interviews

| Route | Main Component(s) | Status | Capabilities & Features |
|---|---|---|---|
| `/app/workforce` | `workforce/page.tsx` | **Completed** | • Deployed contractor directory with current placement, tenure, and department allocation. |
| `/app/workforce/onboarding` | `workforce/onboarding/page.tsx` | **Completed** | • Active onboarding pipeline tracking compliance checklist completion, document uploads, and security clearances. |
| `/app/candidates` | `candidates/page.tsx` | **Completed** | • Candidate pool submitted against approved requisitions. |
| `/app/candidates/interviews/plan/[requestId]` | `interviews/plan/[requestId]/page.tsx` | **Completed** | • Interview panel setup, scheduling, and scorecard rubric configuration. |
| `/app/candidates/interviews/evaluate/[requestId]/[candidateRef]` | `evaluate/.../page.tsx` | **Completed** | • Candidate evaluation interface with competency ratings, notes, and recommendation submission. |
| `/c/[token]` | `c/[token]/page.tsx` | **Completed** | • Secure public onboarding portal for external candidates to complete self-service document onboarding. |

---

## 8. Vendor Portal (External Supplier Interface)

| Route | Main Component(s) | Status | Capabilities & Features |
|---|---|---|---|
| `/vendor` | `vendor/page.tsx` | **Completed** | • Supplier overview dashboard with open requests, active contractor headcount, and pending actions. |
| `/vendor/requisitions`<br>`/vendor/requisitions/[id]` | `vendor/requisitions/page.tsx` | **Completed** | • Marketplace of released requisitions open for candidate sourcing with deadline countdowns. |
| `/vendor/submissions`<br>`.../submissions/[id]/interview` | `vendor/submissions/page.tsx` | **Completed** | • Candidate CV submission, bill-rate proposal entry, and interview progress tracker. |
| `/vendor/rates` | `vendor/rates/page.tsx` | **Completed** | • Agreed contractual rate cards by role and grade. |
| `/vendor/contracts` | `vendor/contracts/page.tsx` | **Completed** | • MSA and Statement of Work (SOW) document hub. |
| `/vendor/onboarding` | `vendor/onboarding/page.tsx` | **Completed** | • Supplier accreditation pipeline and compliance certification submission. |
| `/vendor/profile`<br>`/vendor/support` | `vendor/profile/page.tsx`, `vendor/support/page.tsx` | **Completed** | • Supplier company details, contact management, and helpdesk ticketing. |

---

## 9. Design System & Shared UI Infrastructure

- **ReUI Stepper (`c-stepper-42`)**: Custom modular vertical stepper in `components/reui/stepper.tsx` with animated pulse indicators and secondary teal styling.
- **Sidebar Navigation (`InternalSidebar.tsx`)**: Dynamic collapsible navigation with active route highlights, smooth layout animations (`motion/react`), and live pending badge counts.
- **NumberFlow & Micro-interactions**: Currency formatting, tabular numbers, interactive budget metric inspection cards, and animated badge pulses.
- **Design System Sandbox**: `/design-system` and `/design-system/requisition-kit` for visual regression testing and UI token auditing.
