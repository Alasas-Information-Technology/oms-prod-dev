# DIEZ OMS — Application Route Tree & Requisition Index

## 1. Application Routes (`/app`)

### Operational Dashboard & Core
- `/` — Landing / Redirect
- `/login` — User Authentication
- `/register` — Account Registration
- `/app` — Internal Dashboard Home
- `/app/dashboard` — Executive & Operational Dashboard
- `/app/dashboard-demo` — Visual Dashboard Variant Showcase
- `/app/reports` — Analytics & Reporting Workspace
- `/app/profile` — User Profile Management
- `/design-system` — Platform Design System Tokens & Components Showcase

### Resource Requests & Requisitions
- `/app/requests` — Requests Workspace (All Requisitions & Line Items)
- `/app/requests/mine` — My Requests (Personal Requisitions Tracker with SG-Masters Alignment)
- `/app/requests/new` — Create Resource Request (3-Step Requisition Wizard)
- `/app/requests/mine/new` — Create Personal Request
- `/app/requests/[id]` — Request Detail, Tracking & Approval Gates
- `/app/requests/[id]/documents` — Document Verification & Attachment Management
- `/app/requests/[id]/clarifications/[clarificationId]` — Request Clarification Thread
- `/app/requests/[id]/amendments/[amendmentId]` — Contract & Headcount Amendment Review

### Approvals & Governance
- `/app/approvals` — Central Approval Queue
- `/app/approvals/[id]` — Requisition Gate Decision (Line Manager / Dept Head / HR)
- `/app/hr-review` — Human Resources Requisition Review
- `/app/hr-review/[requestId]/send-back` — HR Requisition Revision / Send-Back Workflow

### Budget & Financial Control
- `/app/budget` — Budget Control Center
- `/app/budget/dashboard` — Fiscal Year & Financial Analytics
- `/app/budget/dept-budget` — Departmental Budget Lines & Allocations
- `/app/budget/master` — Budget Lines Master Data
- `/app/budget/transactions` — Budget Commitments & Disbursement Ledger
- `/app/budget/primitives-demo` — Financial Primitive Components Showcase

### Candidate Sourcing & Interviews
- `/app/candidates` — Candidate Pipeline & Submissions
- `/app/candidates/interviews/plan/[requestId]` — Multi-Round Interview Planning
- `/app/candidates/interviews/evaluate/[requestId]/[candidateRef]` — Candidate Scorecard & Evaluation

### Workforce, Onboarding & Procurement
- `/app/workforce` — Contingent Workforce Directory & Active Placements
- `/app/workforce/onboarding` — Workforce Deployment Checklist
- `/app/onboarding` — Worker Readiness & Joining Formalities
- `/app/procurement` — Procurement & Vendor PO Management
- `/app/vendors` — Registered Supplier Directory
- `/app/leave` — Contingent Worker Time Off & Leave Management

### Administration & Master Data
- `/app/administration/master-data/organization` — Org Hierarchy Canvas & Tree
- `/app/administration/master-data/organization/[id]` — Org Unit Details
- `/app/administration/master-data/business-units` — Business Units Master
- `/app/administration/master-data/departments` — Department Directory & Hierarchy
- `/app/administration/master-data/sections` — Operational Sections Master
- `/app/administration/master-data/salary-grade` — Salary Grade Bands & Scale Overview
- `/app/administration/master-data/salary-grade/create` — Salary Grade Definition
- `/app/administration/master-data/sg-masters` — Unified S&G Master Registry (Deployment, Category, Designation, Grade, Dependency Tier, Benefit)
- `/app/administration/users` — User Administration
- `/app/administration/users/new` — Create Platform User
- `/app/administration/users/[id]` — User Profile & Role Privileges
- `/app/administration/users/import` — Bulk CSV User Import
- `/app/administration/users/vendors` — Supplier User Access Control
- `/app/administration/roles` — RBAC Matrix & Role Permissions
- `/app/administration/security/settings` — Authentication, MFA & Session Security
- `/app/administration/security-dashboard` — Security Auditing & Access Logs
- `/app/administration/settings` — Enterprise Tenancy & System Settings

### External Portals
- `/vendor` — Vendor Self-Service Portal Dashboard
- `/vendor/requisitions` — Published Requisitions Open for Candidate Bidding
- `/vendor/requisitions/[id]` — Vendor Requisition Specification & Candidate Submission
- `/vendor/submissions` — Candidate Submission Tracker
- `/vendor/submissions/history` — Historical Supplier Submissions
- `/vendor/submissions/[id]/interview` — Interview Slot Proposal & Confirmation
- `/vendor/contracts` — Vendor Active Master Service Agreements
- `/vendor/rates` — Vendor Published Rate Cards
- `/vendor/documents` — Compliance & Verification Document Vault
- `/vendor/onboarding` — Supplier Workforce Joining Formalities
- `/vendor/onboarding/[onboardingId]/documents` — Onboarding Document Upload
- `/vendor/profile` — Supplier Organization Profile & Contacts
- `/vendor/support` — Vendor Inquiries & Communications
- `/c/[token]` — Candidate Direct Access Portal (Tasks, Bio & Verification)

---

## 2. Requisition File Inventory (`*requisition*`)

\`\`\`
./types/app/vendor/requisitions
./types/app/vendor/requisitions/[id]
./types/app/vendor/requisitions/[id]/page.tsx
./types/app/vendor/requisitions/page.tsx
./types/components/oms/vendor-portal/VendorRequisitionDetailWorkspace.tsx
./types/components/oms/vendor-portal/VendorRequisitionsWorkspace.tsx
./types/components/oms/requests/NewRequisitionDialog.tsx
./types/components/oms/requests/CreateRequisitionWorkspace.tsx
./app/vendor/requisitions
./app/vendor/requisitions/[id]
./app/vendor/requisitions/[id]/page.tsx
./app/vendor/requisitions/page.tsx
./docs/OMS_Requisition_Flow_Design_v3.md
./docs/requisition-design-guide.md
./components/oms/vendor-portal/VendorRequisitionDetailWorkspace.tsx
./components/oms/vendor-portal/VendorRequisitionsWorkspace.tsx
./components/oms/requests/NewRequisitionDialog.tsx
./components/oms/requests/requisitions.mock.test.ts
./components/oms/requests/requisition-role.context.tsx
./components/oms/requests/foundation/requisition-seed.ts
./components/oms/requests/foundation/requisition.types.ts
./components/oms/requests/foundation/requisition-foundation.test.ts
./components/oms/requests/foundation/requisition-dev-role.context.tsx
./components/oms/requests/foundation/requisition.mock.ts
./components/oms/requests/CreateRequisitionWorkspace.tsx
./components/oms/requests/requisitions.rules.test.ts
./components/oms/requests/requisitions.rules.ts
./components/oms/requests/requisitions.types.ts
./components/oms/requests/requisitions.data.ts
./components/oms/requests/requisitions.mock.ts
./hooks/app/vendor/requisitions
./hooks/app/vendor/requisitions/[id]
./hooks/app/vendor/requisitions/[id]/page.tsx
./hooks/app/vendor/requisitions/page.tsx
./lib/requisition
./lib/components/oms/vendor-portal/VendorRequisitionDetailWorkspace.tsx
./lib/components/oms/vendor-portal/VendorRequisitionsWorkspace.tsx
./lib/components/oms/requests/NewRequisitionDialog.tsx
./lib/components/oms/requests/CreateRequisitionWorkspace.tsx
./lib/hooks/app/vendor/requisitions
./lib/hooks/app/vendor/requisitions/[id]
./lib/hooks/app/vendor/requisitions/[id]/page.tsx
./lib/hooks/app/vendor/requisitions/page.tsx
\`\`\`
