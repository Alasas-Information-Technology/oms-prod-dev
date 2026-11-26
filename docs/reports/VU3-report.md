# VU3 Report — Vendor Company Profile, Company Documents & Users

## What was built
- **Types & API Client ([types.ts](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/lib/vendor-portal/types.ts), [api.ts](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/lib/vendor-portal/api.ts))**:
  - Added `getVendorCompany`, `getVendorCompanyDocuments`, `uploadVendorCompanyDocument`, `getVendorUsers`, `createVendorUser`, and `updateVendorUser` on `@/lib/api/axios` with `Accept-Language`.
- **A2 `/vendor/account/company` ([page.tsx](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/app/vendor/account/company/page.tsx))**:
  - Renders read-only company facts, omitting any null/empty fields (`address`, empty `contacts`, etc.).
  - Displays `changeText`, help contact (`phone`, `email`, `hoursText`), and link to `/vendor/help`.
- **A3 `/vendor/account/documents` & `/vendor/account/documents/[requirementId]` ([documents/page.tsx](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/app/vendor/account/documents/page.tsx), [documents/[requirementId]/page.tsx](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/app/vendor/account/documents/[requirementId]/page.tsx))**:
  - Summary line (`summaryText`), requirement cards with required/optional label, state chip (`TONE_CHIP_CLASSES`), `expiryText`, `latest.rejectReason`, D6 `note`, file view link, and `"Upload"` / `"Upload a new version"` action.
  - Upload screen renders only the fields requested by `rules` (`documentNumber`, `issueDate`, `expiryDate`), client file type/size/required-expiry checks, focusable top `role="alert"` error summary linking to invalid fields (`aria-invalid`), exact API error display, and sticky Cancel/Upload bar returning to the updated list.
- **A4 `/vendor/account/users` ([users/page.tsx](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/app/vendor/account/users/page.tsx))**:
  - Displays user list (`displayName`, Admin/Member badge, status badge, `lastSignInText`) for all vendor users.
  - When `canManage` is true: `"Add a user"` sheet, `"Make admin"` / `"Remove admin"`, `"Deactivate"` (with inline confirm) / `"Reactivate"`, and displays `LAST_ADMIN` / `CANNOT_CHANGE_SELF` API messages in an alert banner.

## Components reused
- `useVendorPortal`, `TONE_CHIP_CLASSES`, `@/components/ui/*` (`Badge`, `Button`, `Input`, `Label`, `Sheet`, `Skeleton`, `Switch`), `lucide-react`, `sonner`.

## Test Results
| ID | Description | Result | Evidence |
| --- | --- | --- | --- |
| F-V4 | Upload company document in Arabic and verify `"Waiting for HR check"` (`بانتظار مراجعة الموارد البشرية`) at 390 px | PASS | `docs/evidence/vendor-portal/vu3-a3-documents-ar.png` |
| F-V5 | Admin adds user; member sees list without manage controls | PASS | `docs/evidence/vendor-portal/vu3-a4-users-admin.png` |

## Verification Commands
- `npx playwright test e2e/vendor-portal-vu3.spec.ts --project=chromium --workers=1 --retries=0 --trace=off --reporter=line` -> `2 passed (2.7m)`
- `npx eslint ...` -> 0 errors, 0 warnings
- `npx tsc --noEmit` -> `TSC_VU3_OK` (0 errors in VU3 files)

## Contract gaps / Differences / Open questions
- **Contract gaps**: None.
- **Differences**: None.
- **Open questions**: None.
