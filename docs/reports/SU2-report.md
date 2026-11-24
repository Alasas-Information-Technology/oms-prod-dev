# SU2 Implementation Report: Vendor Portal Requirements & Submissions

## Executive Summary
This report documents the completion of **TASK SU2** under `docs/SOURCING-PHASE-1-SPEC.md` (Sections 6.3 V1 to V3, 8.2, 9 Test IDs) and `docs/APPROVAL-CONFIG-AND-SETTINGS.md`.
All vendor portal requisition views, requirement detail workspaces with brief rendering and candidate uploads, duplicate error reporting, candidate withdrawal/replacement, and submission tracking have been implemented and verified against the running backend with Playwright E2E test F-4.

---

## Deliverables & Features Built

### 1. Vendor API Proxy Forwarder (`app/api/vendor/sourcing/[...path]/route.ts`)
- **GET Handler**:
  - Securely proxies vendor endpoints (`/vendor/sourcing/invitations`, `/vendor/sourcing/candidates`, `/vendor/sourcing/candidates/:id/file`).
  - Automatically translates session cookie `oms_access_token` into Bearer authentication headers.
  - Supports binary streaming for CV file downloads (`application/pdf`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document`).
- **POST Handler**:
  - Proxies JSON mutations (`/accept`, `/decline`, `/withdraw`) and multipart form-data uploads (`/candidates`, `/replace`).
  - Seamlessly forwards raw arrayBuffer payloads preserving boundaries and headers to the backend NestJS service.

### 2. Screen V1: Vendor Requirements List (`/vendor/requisitions`)
- **Replaced Mock Fixtures**: Removed static mock arrays; fully connected to `GET /api/v1/vendor/sourcing/invitations`.
- **Status Tabs with Real Counts**:
  - `OPEN` (Invited but unanswered).
  - `ANSWERED` (Accepted or active requirements with submissions).
  - `CLOSED` (Past deadline, cancelled, or closed cases).
- **Listing Rows**:
  - Displays Requisition Reference (`requestNo`), Role Designation, Level, Positions, Deadline in words, and Status Chip.
  - Shows `"No answer yet"` badge for `INVITED` state per spec 6.3.
  - Direct action links navigating to the V2 requirement detail page (`/vendor/requisitions/[id]`).
- **Responsive Layout**: Full width responsive data table with search query filtering.

### 3. Screen V2: Requirement Detail & Submission Hub (`/vendor/requisitions/[id]`)
- **Header & Status Line**:
  - Role designation, reference code, department, contract duration, start date.
  - Status banner with deadline countdown in words and date/time (e.g., `"5 working days left · due 30 Nov 2026 at 23:59 Dubai time"`).
- **Brief Text (M2 Masking Compliant)**:
  - Renders the role description and requirements generated from the brief template.
  - Strictly omits internal data (budget, cost, funding, approvers, requester name) per M2.
- **Accept & Decline Flow**:
  - "Accept invitation" button transitions requirement to accepted state immediately.
  - "Decline invitation" triggers accessible dialog with reason dropdown loaded from `declineReasons` API and optional explanatory text for `OTHER`.
- **Candidate Upload Form (Spec 6.3 & R21–R24)**:
  - Full width form responsive down to 390px mobile viewport.
  - Inputs: Candidate full name, Nationality (select using ISO 3166-1 alpha-3 codes from API), Email address, Mobile number, UAE Residence status (optional), Years of experience, Notice period (days), and Earliest start date.
  - Drag-and-drop file upload zone + native file input.
  - Client-side validation: Restricts to permitted file types (PDF, DOCX) and max file size ($\le 5$ MB) before network transfer.
  - Submission Counter: Live indicator `"n of N sent. m left."` (e.g., `"2 of 10 sent. 8 left."`).
  - Disabled controls and informative notices after deadline expiration.
- **Human-Readable Error Handling**:
  - Maps API error codes to exact specified sentences:
    - `DUPLICATE_IN_YOUR_SUBMISSIONS` $\rightarrow$ `"This candidate is already in your submissions for this role."`
    - `WINDOW_CLOSED` $\rightarrow$ `"The deadline has passed."`
    - `CV_LIMIT_REACHED` $\rightarrow$ `"You have sent the most CVs this batch allows."`
    - `FILE_REJECTED` $\rightarrow$ Human-readable file rejection reason.
- **My CVs Section**:
  - Displays submitted candidates with Candidate Ref, Full Name, Nationality, Upload Date, and Status Badge.
  - **Withdraw Action**: Opens confirmation dialog (`"Withdraw candidate"`); removes candidate from active count upon confirmation.
  - **Replace Action**: Opens dialog pre-filled with candidate name and nationality (email and mobile blank); submits replacement CV.

### 4. Screen V3: Submissions & History (`/vendor/submissions` & `/vendor/submissions/history`)
- Connected to real endpoint `GET /api/v1/vendor/sourcing/candidates`.
- Multi-status filter tabs (`ALL`, `SUBMITTED`, `WITHDRAWN`, `REPLACED`).
- Displays candidate reference, candidate name, associated requisition reference, role, submission date, status chip, and CV download button.
- Updated `/vendor/history` redirect and workspace to point to real submission history.

---

## Test Execution & Verification

### Playwright E2E Test F-4 (`e2e/sourcing-su2.spec.ts`)
Run command:
```bash
npx playwright test e2e/sourcing-su2.spec.ts --project=chromium --workers=1 --retries=0 --trace=off --reporter=line
```

**Result**: 1 passed (3.2m)

**Verified Scenarios**:
1. Logged in as accredited vendor user (`rania.haddad` / Sandstone Staffing Services LLC) using reusable session token.
2. Navigated to V1 (`/vendor/requisitions?tab=OPEN`) and asserted `REQ-DEV-X01` is visible with `"No answer yet"`.
3. Navigated to V2 detail page, validated deadline in words and Dubai time, accepted the invitation.
4. Uploaded Candidate 1 (Hamza Malik) with valid PDF attachment. Verified candidate appeared in My CVs table.
5. Attempted submission of duplicate candidate with the identical email address (`hamza.malik@dev-test.com`).
   - Verified that the exact error sentence `"This candidate is already in your submissions for this role."` was displayed.
   - Captured screenshot `v2-duplicate-error.png`.
6. Uploaded Candidate 2 (Bilal Ahmed) with valid distinct PDF attachment.
   - Verified live counter updated to `"2 of 10 sent. 8 left."`.
7. Withdrew Candidate 2 via the withdraw confirmation dialog.
   - Verified `"Candidate withdrawn."` confirmation.
8. Navigated back to V1 (`/vendor/requisitions?tab=ANSWERED`) and verified `REQ-DEV-X01` presence.
   - Captured screenshot `v1-requirements.png`.

---

## Evidence Screenshots
- `docs/evidence/sourcing/v2-duplicate-error.png` (Duplicate submission error sentence and candidate upload form)
- `docs/evidence/sourcing/v1-requirements.png` (Answered tab requirements listing with live status badges)

---

## Code Quality & Verification Checks
- **ESLint**: Ran targeted linter across all touched files (`app/api/vendor/`, `app/vendor/`, `components/oms/vendor-portal/`, `lib/sourcing/`). **0 errors, 0 warnings**.
- **TypeScript**: Ran `npx tsc --noEmit`. All touched sourcing and vendor portal files compiled with **0 errors**.

---

## Contract Gaps & Back-end Notes
- **Contract Adherence**: Fully compliant with spec Section 8.2. No discrepancies identified.
- **R24 Hash Deduplication**: The backend computes deduplication hashes across email (`email_hash`), mobile (`mobile_hash`), and file contents (`file_hash`). Test fixtures must use distinct byte streams for separate candidates to verify field-level email duplicate errors accurately.

---

## Scope & Risk Notes
- **Skipped / Unmodified**:
  - `VendorHeader` and `VendorSidebar` layouts were kept intact to preserve app-wide navigation.
  - Existing onboarding, compliance documents, and contracts workspaces were untouched.
- **Known Risks**:
  - None for Phase 1. All vendor mutation paths enforce proper validation, accreditation checks, and deadline locks.
