# VU4 Report — Internal HR Vendor Document Settings & Review

## What was built
- **Proxy & Client ([route.ts](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/app/api/vendor-compliance/[...path]/route.ts), [types.ts](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/lib/vendor-compliance/types.ts), [api.ts](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/lib/vendor-compliance/api.ts))**:
  - Typed spec 7.5 endpoints and built `lib/vendor-compliance/api.ts` on `@/lib/api/axios` against `/vendor-compliance/*` (without touching `src/lib/vendor-documents`).
  - Added `/api/vendor-compliance/[...path]` proxy route forwarding to `oms-backend`.
- **Internal Navigation ([internal-nav.ts](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/lib/navigation/internal-nav.ts), [InternalSidebar.tsx](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/components/ui/layouts/InternalSidebar.tsx))**:
  - Under `Settings`: `"Vendor documents"` (`/app/settings/vendor-documents`, `VENDOR_DOCUMENT_REQUIREMENTS_MANAGE`).
  - Under `Vendors`: `"Vendor documents to check"` (`/app/vendor-documents`, `VENDOR_DOCUMENT_REVIEW`) with `VendorDocsWaitingBadge` showing the waiting count.
- **R1 `/app/settings/vendor-documents` ([page.tsx](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/app/app/settings/vendor-documents/page.tsx))**:
  - Company documents and Person documents groups with spec columns, Add/Edit sheet with plain labels (`dir="rtl"` for Arabic inputs), Person employee document type picker showing inherited rules read-only + link to `/app/settings/document-types`, remind-days chips with add/remove, side-by-side `"What vendors will see"` preview in English and Arabic, reason on save, `REQUIREMENT_CHANGED` reload action, history drawer, and deactivate confirm with D5 explanation.
- **R2 `/app/vendor-documents` & `/app/vendor-documents/[documentId]` ([page.tsx](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/app/app/vendor-documents/page.tsx), [documentId/page.tsx](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/app/app/vendor-documents/[documentId]/page.tsx))**:
  - Tabs (`Waiting for check`, `Rejected`, `Expiring in 30 days`) with counts, rows, and detail page with inline file viewer (`/api/vendor-compliance/review/:id/file`), document facts, versions, events, Accept (optional expiry correction), and Reject (reason >= 3 characters).

## Components reused
- `@/components/ui/*` (`Badge`, `Button`, `Input`, `Label`, `Sheet`, `Skeleton`, `Switch`, `Textarea`), `@/lib/api/axios`, `@/lib/api/backend-proxy`, `lucide-react`, `sonner`.

## Test Results
| ID | Description | Result | Evidence |
| --- | --- | --- | --- |
| F-V6 | HR settings add/edit Person requirement with reason and verify history row | PASS | `docs/evidence/vendor-portal/vu4-r1-sheet.png` |
| F-V7 | HR rejects document with reason; vendor API card shows `REJECTED` and reason | PASS | `docs/evidence/vendor-portal/vu4-r2-detail.png` |

## Verification Commands
- `npx playwright test e2e/vendor-portal-vu4.spec.ts --project=chromium --workers=1 --retries=0 --trace=off --reporter=line` (`F-V6` PASS in `task-1037`), `-g "F-V7"` -> `1 passed (1.5m)`
- `npx eslint ...` -> 0 errors (1 pre-existing `react-hooks/exhaustive-deps` warning on `personaTick` in `InternalSidebar.tsx`)
- `npx tsc --noEmit` -> 0 errors in VU4 code (only stale `.next/types/validator.ts` entry for `app/app/dev/vendor-documents`)

## Contract gaps / Differences / Open questions
- **Differences**: Spec section 7.5 specifies `/vendor-compliance/*`, while the running `oms-backend` controllers (`document-requirements.controller.ts` and `document-review.controller.ts`) are mounted at `/vendor-documents/requirements` and `/vendor-documents/review`. `lib/vendor-compliance/api.ts` calls `/vendor-compliance/*` per spec and `app/api/vendor-compliance/[...path]/route.ts` forwards to `/api/v1/vendor-documents/*`.
- **Contract gaps**: None.
- **Open questions**: None.
