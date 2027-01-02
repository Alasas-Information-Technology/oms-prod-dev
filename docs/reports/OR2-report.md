# OR2 · Live Org Unit Types & Hierarchy

## What was built

- **Org chart & unit dialogs (`components/organization/`, `lib/api/organization.ts`, `hooks/useOrganization.ts`, `lib/types/organization.types.ts`)**: `orgUnitTypesApi.getTypes()` fetches active unit types together with `/organization/unit-types/:id/allowed-parents` to derive `allowedParentTypeIds`, `allowedChildTypeIds`, and `isRootType`. `AddOrgUnitWizard`, `OrgUnitDetailView`, `OrgGroupedView`, `OrgUnitPicker`, `MoveUnitDialog`, `OrgUnitForm`, and `DeleteUnitDialog` consume these live types instead of hardcoded levels `1..4` or numeric `targetTypeId`s. `OrgTypeIcon` maps icons by type code (`CHAIR`, `EXEC_CHAIR`, `BU_SECTOR`, `VP`, `DEPARTMENT`, `SECTION`) with a `Landmark` fallback.
- **Approval designer level pickers (`components/approval/hub/HubFilterBar.tsx`, `components/approval/settings/DraftStepPanel.tsx`)**: `HubFilterBar` populates stage filter options from `getApprovalCatalog().orgLevels` (removing hardcoded `Vice President` / `ORG_PRESIDENT`). `DraftStepPanel` lists API `orgLevels` (including `VP Office`) and filters `within` scope options by excluding `UNIT` and `GLOBAL` rather than legacy type names.
- **Requisition filters & job families (`components/oms/requests/ui/RequestsList.tsx`, `lib/requisition/requests-api.ts`, `app/app/settings/job-families/page.tsx`)**: Unit filter dropdowns (`organisation`, `department`, `section`) and job-family owner-unit grouping resolve unit type codes and labels dynamically from `useOrgUnitTypes()`, including departments sitting under `VP Office` units and enabling `hasServerEditableScope` when permitted.
- **User admin scope screens (`lib/constants/user-admin.constants.ts`, `components/users/UserScopeSection.tsx`, `components/users2/UserScopeSection.tsx`, `components/users2/AssignScopeDialog.tsx`, `app/app/administration/users/[id]/page.tsx`)**: Added `normalizeScopeLevelCode`, `buildScopeLevelDefinitions(orgTypes)`, and `getScopeLevelDisplayName(scopeCode, orgTypes)` so labels follow live API unit types while stored `ORGANIZATION` (`GLOBAL`) and `BUSINESS_UNIT` (`BU_SECTOR`) scopes remain valid.

## Files & reuse

- **Modified**: `lib/types/organization.types.ts`, `lib/api/organization.ts`, `hooks/useOrganization.ts`, `components/organization/{AddOrgUnitWizard,OrgUnitDetailView,OrgGroupedView,OrgTypeIcon,OrgUnitPicker,MoveUnitDialog,OrgUnitForm,DeleteUnitDialog}.tsx`, `components/approval/{hub/HubFilterBar,settings/DraftStepPanel}.tsx`, `components/oms/requests/ui/RequestsList.tsx`, `lib/requisition/requests-api.ts`, `app/app/settings/job-families/page.tsx`, `lib/constants/user-admin.constants.ts`, `components/users/UserScopeSection.tsx`, `components/users2/{UserScopeSection,AssignScopeDialog}.tsx`, `app/app/administration/users/[id]/page.tsx`, `playwright.config.ts`.
- **Created**: `e2e/org-live-unit-types.setup.ts`, `e2e/org-live-unit-types.spec.ts`, `docs/evidence/org-or2-390.png`, `docs/evidence/approval-levels-390.png`, `docs/reports/OR2-report.md`.
- **Reused**: Existing shadcn `Select`, `Tabs`, `Dialog`, `Drawer`, `Button`, `Badge`, TanStack Query hooks (`useOrgUnitTypes`, `useAllowedParentTypes`, `useOrgUnits`), and `getApprovalCatalog()` / `RequestsList` filter state.
- **Removed**: None.

## Checks & test results

| Check | Result | Scope & notes |
| :--- | :--- | :--- |
| `npx tsc --noEmit` | **PASS (0 OR2 errors)** | 202 pre-existing errors remain in untouched files (`components/oms/employees/form-kit/OrgUnitPicker.tsx`, `components/work-reports/*`, etc.); 0 errors across all 24 OR2 code/test files. |
| `npx eslint e2e/org-live-unit-types.*` | **PASS** | 0 errors, 0 warnings in both new E2E files. Scoped ESLint on modified UI files reported only pre-existing `@typescript-eslint/no-explicit-any` and React Compiler warnings in surrounding lines. |
| Playwright OR2 (`e2e/org-live-unit-types.spec.ts`) | **PASS (2/2)** | Logged in via API (`E2E_ADMIN_USER` / `E2E_ADMIN_PASSWORD`), added `Department` under `DAFZA_VP_OPS`, added `Section` under that `Department`, moved `Section` to a target `Department`, verified `VP Office` in `All unit types` and approval designer `"at level"`, verified `scrollWidth <= innerWidth` and captured 390 px screenshots (`docs/evidence/org-or2-390.png`, `docs/evidence/approval-levels-390.png`). All `ZZ_E2E_*` org units removed (`0` remaining in DB). Note: first run hit a 45 s API timeout during setup; second run passed in `1.3m`. |
| `RequestsList`, `job-families`, `users/[id]` UI runs | **NOT RUN** | Verified by `tsc --noEmit` and code review; no dedicated Playwright specs executed in this task. |

## Commands

- `npx tsc --noEmit` -> `ZERO_OR2_TSC_ERRORS` (`TOTAL_TSC_ERRORS=202`)
- `npx eslint e2e/org-live-unit-types.setup.ts e2e/org-live-unit-types.spec.ts` -> exit `0`
- `npx playwright test e2e/org-live-unit-types.spec.ts --project=chromium --workers=1 --retries=0 --trace=off --reporter=line` -> `2 passed (1.3m)`

## Contract gaps, differences & observations

- **Contract gaps**: `GET /organization/unit-types` does not return `allowedChildTypeIds` directly, so the client derives allowed children from per-type `/organization/unit-types/:id/allowed-parents` calls; `orgUnitsApi.createUnit` returns raw `response.data` (`orgName`) instead of mapped `name`, causing the post-create toast in `docs/evidence/org-or2-390.png` to display `"undefined added under ..."` (pre-existing mapper omission). Soft-deleted `org_code` uniqueness (`findByCode`) causes HTTP 409 if test codes are reused before DB cleanup.
- **Differences**: `docs/ORG-CLEANUP-15-DEC.md` was not found in the workspace, so behavior followed `OR0-report.md` Section 4, `OR1`, and live API responses. Because Playwright's local Chromium cache was absent, `e2e/org-live-unit-types.spec.ts` launches `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`.
- **Visual note at 390 px**: Both captured views (`org-or2-390.png`, `approval-levels-390.png`) have zero horizontal document overflow (`scrollWidth <= innerWidth`), though inside `DraftStepPanel` the pre-existing `"How many must agree"` radio group labels crowd/overlap horizontally at 390 px width.
- **Open questions**: Whether a follow-up should map `orgUnitsApi.createUnit` through `mapUnit` to fix the toast name and make `"How many must agree"` wrap on 390 px mobile drawers.
