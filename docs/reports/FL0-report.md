# FL0 Read-Only Audit Report (`docs/SELECTION-AND-ONBOARDING-SPEC.md`)

`DB_NAME()`: `DIEZ-BUILD-DB`

> Read-only audit conducted on `DIEZ-BUILD-DB`, `oms-backend`, and `oms-prod-dev`. No code or data was modified. Counts and codes only (no names, emails, or phone numbers).

---

## 1. SQL Fit

- **`kscr-restructure-01-masters.sql` status:** **Already run.**
  - `masters.tbl_Pillar_Weights` exists (0 rows).
  - `masters.tbl_Pillar_Weights_History` exists (0 rows).
  - `masters.usp_Save_Pillar_Weights` exists.
  - `grade.tbl_Grade_Family` exists.
  - All four new columns exist: `masters.tbl_Job_Family.org_unit_id` (uniqueidentifier), `masters.tbl_Job_Family.job_description` (nvarchar(max)), `grade.tbl_Grade_Benifit.profile_code` (varchar(30)), `grade.tbl_Grade_Benifit.profile_name` (nvarchar(150)).
- **Selection engine status:** **Version 3 (`selection-engine-01-tables.sql` & `selection-engine-02-seed-views-rules.sql`) is already installed.**
  - `masters.tbl_Job_Family.jd_version_no` exists (int).
  - `selection.tbl_Pillar_Weights` does not exist (v2 table absent).
  - All 33 version 3 tables exist across `masters`, `screening`, and `selection`:
    - `masters.tbl_Certifications`: 0
    - `masters.tbl_Confidence_Level`: 3
    - `masters.tbl_Experience_Relevance`: 4
    - `masters.tbl_Flag_Type`: 8
    - `masters.tbl_Job_Family_History`: 0
    - `screening.tbl_Candidate_Screening`: 0
    - `screening.tbl_Eligibility_Rule_Nationalities`: 0
    - `screening.tbl_Eligibility_Rule_Sets`: 0
    - `screening.tbl_Eligibility_Rules`: 0
    - `screening.tbl_Nationality`: 0
    - `screening.tbl_Screening_Audit`: 0
    - `screening.tbl_Screening_Basis`: 0
    - `selection.tbl_AI_Runs`: 0
    - `selection.tbl_Candidate_Credentials`: 0
    - `selection.tbl_Candidate_Evaluation_Pillar_Scores`: 0
    - `selection.tbl_Candidate_Evaluations`: 0
    - `selection.tbl_Candidate_Experience`: 0
    - `selection.tbl_Candidate_Final_Scores`: 0
    - `selection.tbl_Candidate_Flags`: 0
    - `selection.tbl_Candidate_Score_Evidence`: 0
    - `selection.tbl_Candidate_Skills`: 0
    - `selection.tbl_Interview_Panel`: 0
    - `selection.tbl_Interview_Plan_Items`: 0
    - `selection.tbl_Interview_Turns`: 0
    - `selection.tbl_Interviews`: 0
    - `selection.tbl_Line_Profile_Choice`: 0
    - `selection.tbl_Line_Profile_Snapshot`: 0
    - `selection.tbl_Profile_Certifications`: 0
    - `selection.tbl_Profile_Experience`: 0
    - `selection.tbl_Profile_History`: 0
    - `selection.tbl_Selection_Audit`: 0
    - `selection.tbl_Selection_Decisions`: 0
    - `selection.tbl_Shortlist`: 0
- **`masters.tbl_Attribute_Pillars` (6 rows):**
  - `KNOW` | `Knowledge` | `RATED`
  - `SKIL` | `Skills` | `RATED`
  - `COMP` | `Competencies` | `RATED`
  - `RESP` | `Responsibility` | `RATED`
  - `CERT` | `Certifications` | `RULE_BASED`
  - `EXPR` | `Work Experience` | `RULE_BASED`
  - Seed list check: all 6 codes match `selection-engine-02-seed-views-rules.sql` part 2.
- **`masters.tbl_Selection_Filters` (3 rows):**
  - `GEN` | `GENDER` | `filter_mode`: `RATED`
  - `AGE` | `AGE` | `filter_mode`: `RATED`
  - `COUNTRY` | `NATIONALITY` | `filter_mode`: `RATED`
  - Seed list check: all 3 codes match part 2, **however** `filter_mode` in DB is `RATED` whereas part 2's seed script specifies `'RULE_BASED'` (because `WHERE NOT EXISTS` skips existing rows).
- **Version 3 install check (`oms-prod-dev/docs/selection-engine-01-tables.sql`):**
  - Preflight tables (`masters.tbl_Attribute_Pillars`, `masters.tbl_Selection_Filters`, `masters.tbl_Job_Family`, `requisition.tbl_Requisition_Lines`, `sourcing.tbl_Candidates`, `grade.tbl_Grade_Benifit`, `masters.tbl_Org_Unit`, `masters.tbl_Designation`, `auth.tbl_Users`, `masters.tbl_Pillar_Weights`, `grade.tbl_Grade_Family`) all exist.
  - Because all 33 `@v3` tables + `jd_version_no` exist and `selection.tbl_Pillar_Weights` is absent, the idempotency guard (`already on version 3?`) triggers and exits cleanly (`Version 3 is already installed. Nothing to do.`). No v2 cleanup is needed.

**Selection engine version 3 fits: yes**

---

## 2. Job Profiles on Lines

- **`requisition.tbl_Requisition_Line_Grades` columns:**
  - `line_id` (`uniqueidentifier`, NOT NULL)
  - `grade_id` (`uniqueidentifier`, NOT NULL)
  - `salary_grade_id` (`uniqueidentifier`, NULL)
  - `salary_min` (`decimal`, NULL)
  - `salary_max` (`decimal`, NULL)
  - `resources` (`int`, NULL)
  - `source` (`varchar(6)`, NOT NULL)
- **Line grade distribution (`requisition.tbl_Requisition_Lines`, total = 3):**
  - 0 grades: `2` lines
  - 1 grade: `1` line
  - >1 grade: `0` lines
  - Multi-grade lines with exactly 1 `AUTO` grade: `0`
- **Grade benefit integrity:**
  - Total rows in `requisition.tbl_Requisition_Line_Grades`: `1`
  - Null `salary_grade_id`: `0`
  - Missing in `grade.tbl_Grade_Benifit`: `0`
  - Deleted (`is_deleted = 1`) in `grade.tbl_Grade_Benifit`: `0`
- **Line `job_family_id` & additional JD text (revision 4):**
  - Stored directly on `requisition.tbl_Requisition_Lines`: `job_family_id` (`varchar`), `jd_additional_text` (`nvarchar`), alongside `jd_id`, `jd_version_no`, `jd_standard_text`, `functional_area_source`.
- **KR1 `/kscr/job-profiles` endpoints to reuse (`oms-backend/src/modules/requisition/kscr/kscr.controller.ts`):**
  - `GET /kscr/job-profiles`
  - `GET /kscr/job-profiles/:salaryGradeId`
  - `PATCH /kscr/job-profiles/:salaryGradeId`
  - `PUT /kscr/job-profiles/:salaryGradeId/families`
  - `PUT /kscr/job-profiles/:salaryGradeId/weights`
  - `GET /kscr/job-profiles/:salaryGradeId/weights/history`
- **`vendor.tbl_Vendor_Service_Charges` & grade benefits:**
  - `vendor.tbl_Vendor_Service_Charges` columns: `vendor_service_charge_id`, `vendor_id`, `fiscal_year_id`, `grade_benefit_id`, `service_charge_amount`, `is_active`.
  - Current row count: `0` rows total (`masters.tbl_Fiscal_Year` has `FY2026` with `status = 'OPEN'`, `is_delete = 0`, and `FY2027` with `status = 'FROZEN'`, `is_delete = 1`).
  - **FK mismatch:** `FK_tVSC_grade_benefit` on `vendor.tbl_Vendor_Service_Charges.grade_benefit_id` references **`vendor.tbl_Grade_Benefits` (`grade_benefit_id`)**, NOT `grade.tbl_Grade_Benifit` (`salary_grade_id`).
  - `grade.tbl_Grade_Benifit` columns: `salary_grade_id`, `deployment_id`, `category_id`, `designation_id`, `grade_id`, `is_active`, `is_deleted`, `created_by`, `created_date`, `modified_by`, `modified_date`, `profile_code`, `profile_name`.
- **Line budget per position:**
  - Stored at line level on `requisition.tbl_Requisition_Lines`: `line_cost`, `max_salary`, `max_salary_grade_id`, `resources`, `months`, `duration_months`, `budget_auto` (no per-position budget column on `tbl_Requisition_Positions`).

---

## 3. Existing Onboarding

- **Database:**
  - `onboarding.CandidateAccessTokens` (`TokenId`, `OnboardingId`, `TokenHash`, `ExpiresAt`, `ConsumedCount`, `RevokedAt`, `CreatedAt`). No onboarding case, document, or joining-date tables exist.
- **Back end (`oms-backend`):**
  - `src/modules/candidate-tokens/` exists for token management; **no `onboarding` module** exists in `oms-backend/src/modules/`.
- **Front end (`oms-prod-dev`):**
  - Routes/components:
    - `app/app/onboarding/page.tsx` -> `components/oms/workforce/WorkforceOnboardingWorkspace.tsx` (reads from mock `listOnboardingCases` in `@/src/lib/demo-data`).
    - `app/app/workforce/onboarding/`
    - `components/oms/dashboard/widgets/OnboardingCasesTile.tsx`
    - `app/vendor/onboarding/[onboardingId]/documents/page.tsx` -> `components/oms/vendor-documents/VendorDocumentsWorkspace.tsx`
  - `src/lib/vendor-documents/api.ts`:
    - Currently has `export const USE_FIXTURES = true;` using mock fixtures.
    - When `USE_FIXTURES = false`, calls `/api/v1/vendor/onboarding/${onboardingId}/documents` (where `onboardingId` is a UUID/fixture key for the onboarding workspace, not yet backed by a real NestJS `/vendor/onboarding` controller).
- **Reuse vs conflict with Spec §10:**
  - Spec §10 replaces the mock `/app/onboarding` workspace with real `/onboarding` & `/onboarding/:id` APIs, and replaces `/vendor/onboarding/[onboardingId]/documents` with `/vendor/awarded/:id` (with a redirect from `/vendor/onboarding/[onboardingId]/documents` to `/vendor/awarded`).

---

## 4. Statuses

- **`sourcing.tbl_Candidates.status`:**
  - **No SQL `CHECK` constraint** on `status` (only `CK_tC_duplicate_basis` exists).
  - Code values used in `sourcing.texts.ts` & `vendor-portal.service.ts`: `SUBMITTED`, `WITHDRAWN`, `REPLACED`, `UNDER_REVIEW` (0 rows in DB).
- **`sourcing.tbl_Sourcing_Cases.status`:**
  - **SQL `CHECK` constraint `CK_SrcCase_Status`:** `status IN ('TO_INVITE', 'COLLECTING', 'CVS_RECEIVED', 'CLOSED_NO_CVS', 'CANCELLED')` (0 rows in DB).
  - **Conflict:** Spec §8 (`G5`) requires `SELECTION_DONE`, which is not in `CK_SrcCase_Status`.
- **Status text builders:**
  - `oms-backend/src/modules/sourcing/sourcing.texts.ts` (`getStatusText(status, entityType, lang)` for `CASE`, `INVITATION`, `CANDIDATE`).
- **Withdraw and Replace checks (`oms-backend/src/modules/sourcing/vendor-portal/vendor-portal.service.ts`):**
  - Both `withdrawCandidate` and `replaceCandidate` explicitly require `status === 'SUBMITTED'` (throws error otherwise). Spec §8 (`G2`) requires `409 CV_UNDER_REVIEW` when `PICKED` / under review.

---

## 5. Positions

- **`requisition.tbl_Requisition_Positions` columns:**
  - `position_id` (`uniqueidentifier`, NOT NULL)
  - `requisition_id` (`uniqueidentifier`, NOT NULL)
  - `position_no` (`smallint`, NOT NULL)
  - `status` (`varchar`, NOT NULL)
  - `filled_on` (`date`, NULL)
  - `line_id` (`uniqueidentifier`, NULL)
- **Status values & constraints:**
  - No SQL `CHECK` constraint on `status` (0 rows in DB).
  - `oms-backend/src/modules/requisition/adapters/requisition-line.adapter.ts` inserts rows with `status = 'OPEN'` when a `REQUISITION_LINE` approval is `APPROVED`.
  - No existing backend code sets `HELD` or `FILLED` (or populates `filled_on`).

---

## 6. Employee Module

- **Create service (`oms-backend/src/modules/employees/create/employee-create.service.ts` & `employee-create.dto.ts`):**
  - Required fields (`parseEm4CreateEmployee`): `employeeCode`, `offerLetterReference`, `firstName`, `lastName`, `joiningDate`, `employmentType`, `employmentStatus`, `orgUnitId`, `isInternational`, `dateOfBirth`, `nationality`, `gender`, `presentAddress` (`country`, `city`), `emergencyContacts` (at least 1 with `contactName`, `relationship`, `mobileNumber`, and 1 primary). Conditionally required: `gradeId` (permanent/fixed-term non-outsourced), `vendorId` (when `isOutsourced = true`), `contractEndDate` (fixed-term/temporary).
- **Employment status values:**
  - `CK_Employee_EmploymentStatus`: `employment_status IN ('ACTIVE', 'ON_LEAVE', 'INACTIVE')` (DB has 3 `ACTIVE` rows).
  - **Missing:** No pre-joining / not-yet-joined state and no `"DID_NOT_JOIN"` / closed state.
- **Vendor link column:**
  - `employee.tbl_Employee_Assignment.vendor_id` (`uniqueidentifier`, NULL) and `contract_end_date` (`date`, NULL).
- **Activation & what "active" switches on:**
  - `employee.vw_Employee_Effective_Status` computes `is_effective_active = 1` iff:
    `is_deleted = 0 AND is_active = 1 AND archived_on IS NULL AND ISNULL(employment_status, 'ACTIVE') <> 'INACTIVE' AND (end_of_service_date IS NULL OR end_of_service_date >= today_AST)`.
  - `is_effective_active = 1` gates: user login (`auth-core.service.ts`, `jwt.strategy.ts`), role grants (`identity.repository.ts`), org-unit headship (`org-unit-validation.service.ts`), and portal invitation (`portal-access.service.ts`).
- **HV rules & activation fields:**
  - Mutations go through `EmployeeMutationService` (`employee-mutation.service.ts`) and `ChangeSetService` (`history/change-set.service.ts`) with temporal `effective_from` / `effective_to` versioning and `superseded_version` guards.
  - Because `EmployeeCreateService` already validates all required fields on creation, creating a non-active employee at award time (before vendor provides email/mobile/documents) conflicts with `EmployeeCreateService`'s strict DTO unless a dedicated pre-onboarding/inactive creation path or relaxed DTO is used.
- **Monthly rate / contract reference:**
  - `sourcing.tbl_Contracts` exists (`contract_id`, `contract_no`, `position_vendor_id`, `candidate_id`, `vendor_service_charge_id`, `salary_rate`, `service_charge_rate`, `pension_rate`, `contract_value`, `status`, `oracle_po_number`, etc.), but has no FK to `employee.tbl_Employee`.

---

## 7. Employee Documents

- **`employee.tbl_Employee_Document`:**
  - `CK_EmployeeDocument_Status`: `document_status IN ('IDLE', 'ACTIVE')`.
  - **No review state** exists (no `review_status` for pending HR check / accepted / rejected, and no `rejection_reason` column).
- **Non-active employees holding documents:**
  - **Yes.** `resolveEmployeeId` (`employees/documents/resolve-employee.ts`) only checks `is_deleted = 0` on `employee.tbl_Employee`, so an `INACTIVE` / `is_active = 0` employee can hold documents.

---

## 8. Logins

- **`IdentityProvisioningService.provision(tx, employeeId, options)` (`oms-backend/src/modules/identity/identity-provisioning.service.ts` & `identity.repository.ts`):**
  - Inputs: `tx` (`QueryRunner`), `employeeId`, `options: IdentityActor` (`actorUserId`, `reason`).
  - Reads `employee.tbl_Employee` + active `work_email` from `tbl_Employee_Contact`.
  - Inserts into `auth.tbl_Users`: `UserType = N'INTERNAL'`, `Username = email`, `Email = email`, `linked_employee_id = employeeId`, `is_active = await status.isEffectiveActive(employeeId, tx)`.
  - Grants `EMPLOYEE` role (`masters.tbl_Roles.role_code = 'EMPLOYEE'`).
  - Returns `{ userId, employeeId }` without creating any password, credential, or invitation.
- **Invitation path:**
  - `PortalAccessService.send(id, actor, key, resend)` (`oms-backend/src/modules/identity/portal-access.service.ts`) checks `r.user_id`, `r.is_active && r.is_effective_active`, generates a random token (`secret`), records invitation/delivery rows, and sends via `IdentityMailService`.
- **Email already used error:**
  - `IdentityRepository.emailAvailable` (or SQL error `2601`/`2627`) throws `WORK_EMAIL_TAKEN` via `identityError('WORK_EMAIL_TAKEN')`.

---

## 9. Approval Engine

- **Subject type registration:**
  - Adapters implement `ApprovalSubjectAdapter` and call `this.adapterRegistry.register(this)` (`oms-backend/src/modules/approval/adapters/adapter.registry.ts`), e.g. `RequisitionLineAdapter` (`REQUISITION_LINE`) and `LeaveRequestAdapter` (`LEAVE_REQUEST`).
- **Process seeding & binding:**
  - Seeded in `approval.tbl_Process_Definitions`, `approval.tbl_Process_Versions`, `approval.tbl_Step_Definitions`, and bound in `approval.tbl_Process_Bindings` (e.g. `oms-backend/scripts/seed-leave-standard.ts`).
- **`ORG_HEAD` `DEPARTMENT` resolver input (`oms-backend/src/modules/approval/resolvers/org-head.resolver.ts`):**
  - Config `{ level: 'DEPARTMENT' }`; takes `ctx.orgUnitId` and `ctx.today` to walk ancestry and resolve the primary active head.
- **Withdraw (`oms-backend/src/modules/approval/engine/approval-engine.service.ts`):**
  - `withdraw(dto, em)` verifies `instance.requesterUserId === dto.requesterUserId`, rejects terminal statuses (`APPROVED`, `REJECTED`, `WITHDRAWN`, `CANCELLED`, `EXPIRED`), checks `settings.allowWithdraw !== 'NEVER'`, cancels pending tasks, and sets status to `WITHDRAWN`.
- **Front-end Approvals Hub card registry:**
  - `oms-prod-dev/lib/approval/subjectTypeRegistry.ts` (`REGISTRY` mapping subject codes to `label`, `Icon`, `badgeClass`, `buildLink`). Needs a `CANDIDATE_SELECTION` entry.

---

## 10. AI Provider

- **`AdviceProviderClient` (`oms-backend/src/modules/requisition/request-flow/advice/provider-client.ts`):**
  - `@Injectable()` NestJS service using `fetch`; **can be called from a background worker**.
  - **Timeouts & limits:** Caller passes `timeoutSeconds` (enforced via `AbortController`). Retries **once** (after 400 ms) on timeout (`AbortError` / `TIMEOUT`), HTTP `429`, or `5xx`. Uses `temperature: 0.2`. No character limit in `AdviceProviderClient` itself (`cv-ai-reader.service.ts` slices CV text to `16_000` chars with `timeoutSeconds: 15`).
  - **Function schema:** Passed as OpenAI-compatible `tools: [{ type: 'function', function: params.functionSchema }]` and `tool_choice: { type: 'function', function: { name: params.functionSchema.name } }`.
- **PII-scrubbing / redaction:**
  - **None exists** in `sourcing`, `requisition`, or `selection`. Must be built for C3 before calling `AdviceProviderClient`.

---

## 11. Sourcing Views

- **`GET /sourcing/cases/:caseId/candidates` (`sourcing.controller.ts` & `sourcing.service.ts`):**
  - Permission: requires `SOURCING_CV_VIEW`.
  - Masking: hides `vendor` object (`null`) unless caller has `SOURCING_VIEW_ALL` (M1).
  - **Gap:** Currently returns `nationality` and `residence`, which must be excluded in selection/post-screening views per spec §14.3.
- **`GET /sourcing/candidates/:candidateId/file`:**
  - Permission: requires `SOURCING_CV_VIEW`. Decrypts stored file and logs `CV_DOWNLOADED` event.
- **BC1 CV text extraction to reuse:**
  - Function `extractCvText(buffer: Buffer, contentType: string)` in `oms-backend/src/modules/sourcing/vendor-portal/cv-text-extractor.ts` (supports PDF via `pdfjs-dist` and DOCX via `mammoth`, capped at `20_000` chars).

---

## 12. Front End

- **Case page tabs:** `oms-prod-dev/app/app/sourcing/[caseId]/page.tsx` (`activeTab` state: `"vendors" | "cvs" | "activity"`).
- **Navigation config:** `oms-prod-dev/lib/navigation/internal-nav.ts`.
- **People search component:** `lookupUsers` in `oms-prod-dev/lib/approval-config/api.ts` (`/lookup/users?q=&limit=`); procurement user search pattern in `oms-prod-dev/components/sourcing/ReassignCaseDialog.tsx`.
- **KU1 Job profiles sheet:** `oms-prod-dev/app/app/settings/job-profiles/page.tsx` — uses `<Tabs>` with `<TabsList>` (`profile`, `families`, `weights`); add new tabs via `<TabsTrigger>` + `<TabsContent>`.
- **Percentage / number input with steppers:** `NumberFlowInput` (`oms-prod-dev/components/oms/requests/ui/NumberFlowInput.tsx`, supports `min`, `max`, `step`, `suffix`); also `PersonStepper.tsx`.
- **Vendor Awarded placeholder:** `oms-prod-dev/components/vendor-portal/VendorShell.tsx` (`{ key: "awarded", href: "/vendor/awarded", ... }` gated by `me?.modules?.awarded`); `/vendor/awarded` page does not exist yet.
- **`targetToRoute` mapper:** `oms-prod-dev/lib/vendor-portal/api.ts` (`TENDER`, `TENDER_CVS`, `CV`, `COMPANY_DOCUMENT`, `NOTIFICATIONS`; missing `AWARDED` / `INTERVIEW_CONFIRM` targets).

---

## 13. Conflicts

1. **`vendor.tbl_Vendor_Service_Charges` FK mismatch:** References `vendor.tbl_Grade_Benefits` (`grade_benefit_id`), whereas selection job profiles use `grade.tbl_Grade_Benifit` (`salary_grade_id`). Rate card lookup in Stage H2 cannot join directly on `salary_grade_id` without mapping or schema alignment.
2. **`CK_SrcCase_Status` blocks `SELECTION_DONE`:** `sourcing.tbl_Sourcing_Cases.status` only allows `TO_INVITE`, `COLLECTING`, `CVS_RECEIVED`, `CLOSED_NO_CVS`, `CANCELLED`.
3. **`tbl_Employee` status & required fields:** `CK_Employee_EmploymentStatus` lacks a pre-joining / `NOT_JOINED` / `DID_NOT_JOIN` state, and `EmployeeCreateService` requires fields (`offerLetterReference`, `joiningDate`, `presentAddress`, `emergencyContacts`, `workEmail`) that are not yet available at H5 (award save).
4. **`tbl_Employee_Document` lacks HR review state:** Only `IDLE` / `ACTIVE` exist; no pending/accepted/rejected-with-reason columns exist.
5. **Existing `GET /sourcing/cases/:caseId/candidates` exposes `nationality` and `residence`:** Conflicts with spec §14.3 blind-review masking after screening.
6. **`masters.tbl_Selection_Filters.filter_mode`:** Seeded as `RATED` in DB vs `RULE_BASED` in `selection-engine-02-seed-views-rules.sql`.

---

## What the SQL must add or change

- **`selection-engine-02-seed-views-rules.sql`:**
  - Update `masters.tbl_Selection_Filters.filter_mode` to `'RULE_BASED'` for `GEN`, `AGE`, `COUNTRY` if needed (currently `'RATED'` in DB).
- **`onboarding-01.sql` (and sourcing/employee migrations):**
  - Alter `CK_SrcCase_Status` on `sourcing.tbl_Sourcing_Cases` to add `'SELECTION_DONE'`.
  - Add `CHECK` constraint or support for candidate statuses (`PICKED`, `SELECTED`, `NOT_SELECTED`) on `sourcing.tbl_Candidates`.
  - Add `sourcing.tbl_Awards` (or award columns) for monthly rate, PR number, LPO number/date/amount/file, `state` (`OPEN`, `ISSUED`, `TO_CANCEL`, `CANCELLED`), and reason/correction audit.
  - Add `onboarding` tables (`tbl_Onboarding_Cases`, `tbl_Onboarding_Joining_Proposals`, `tbl_Onboarding_Events`) referencing award, candidate, position, employee, and vendor.
  - Alter `employee.tbl_Employee` (`CK_Employee_EmploymentStatus`) to allow pre-joining (e.g. `PRE_JOINING` / `PENDING_JOIN`) and `DID_NOT_JOIN` states, and ensure `vw_Employee_Effective_Status` treats both as `is_effective_active = 0`.
  - Add HR review columns to `employee.tbl_Employee_Document` (e.g. `review_status` for `PENDING_HR_CHECK`, `ACCEPTED`, `REJECTED`, plus `rejection_reason`, `reviewed_by`, `reviewed_at`).
  - Seed `CANDIDATE_SELECTION` subject type and `SOURCING_SELECTION_APPROVAL` process definition/version/binding in `approval.*`.
  - Seed new permissions (`SELECTION_DESIGN_MANAGE`, `SELECTION_VERIFY`, `SCREENING_MANAGE`, `SCREENING_APPROVE`, `SCREENING_AUDIT`, `PROCUREMENT_AWARD_MANAGE`, `ONBOARDING_MANAGE`, `ONBOARDING_VIEW_ALL`, `VENDOR_ONBOARDING_RESPOND`).

---

## Contract gaps

- **`/vendor/awarded` & `targetToRoute`:** `AWARD_NEW`, `AWARD_DOCUMENTS`, `AWARD_JOINING_DATE`, and `INTERVIEW_CONFIRM` targets are not yet in `targetToRoute` (`oms-prod-dev/lib/vendor-portal/api.ts`), and `modules.awarded` is not yet returned by backend `/vendor/portal/me`.
- **Rate card lookup:** Contract must specify how `salary_grade_id` (`grade.tbl_Grade_Benifit`) maps to `vendor.tbl_Grade_Benefits` (`grade_benefit_id`) for `vendor.tbl_Vendor_Service_Charges` (currently 0 rows).
- **Employee pre-joining creation:** Contract must define which `EmployeeCreateService` fields are deferred until onboarding completion (I4–I7) vs required at award save (H5).
- **`/vendor/onboarding/[onboardingId]/documents` redirect:** `onboardingId` in existing mock fixtures must map to the new `tbl_Onboarding_Cases.onboarding_id` when redirecting to `/vendor/awarded`.

---

## Risks

1. **PII leakage to AI:** No PII redaction utility exists yet; calling `AdviceProviderClient` before implementing and unit-testing C3 redaction will send unredacted PII to the LLM.
2. **Rate card empty & schema split:** `vendor.tbl_Vendor_Service_Charges` has 0 rows and points to `vendor.tbl_Grade_Benefits`, so Stage H2 will always show `"No rate card value"` unless mapped and populated.
3. **Employee activation & headcount:** Creating `tbl_Employee` at H5 with `employment_status = 'INACTIVE'` or a new `PRE_JOINING` status must be verified against all `vw_Employee_Effective_Status` consumers so pre-joiners are excluded from headcount, org-unit headship, and login until Mark as joined (I8).
4. **Vendor withdraw/replace race:** `vendor-portal.service.ts` checks `status === 'SUBMITTED'`, but `PICKED` / `UNDER_REVIEW` candidates must consistently return `409 CV_UNDER_REVIEW` per spec §8.
