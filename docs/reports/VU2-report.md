# VU2 Report — Vendor Tenders, Tender Detail, Send CV & My CVs

## What was built
- **Sourcing Proxy, Types & Client ([route.ts](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/app/api/vendor/sourcing/[...path]/route.ts), [types.ts](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/lib/sourcing/types.ts), [api.ts](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/lib/sourcing/api.ts))**:
  - Forwarded `Content-Language` on GET/POST JSON responses in `/api/vendor/sourcing/[...path]`.
  - Added spec 7.2 additive fields: `timeText`, `tone` on `VendorInvitationListItem`; `language`, `notice` on `VendorInvitationDetail.brief`; `statusCounts` on `VendorSubmissionsResponse`; `nationalityCode` on `VendorCandidateItem`; `invitationId` on `VendorSubmissionItem`.
  - Updated `lib/sourcing/api.ts` to send `Accept-Language` via `vendorHeaders()` on all `/vendor/sourcing/*` requests and support `q` on `getVendorInvitations`.
- **T1 `/vendor/tenders` ([page.tsx](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/app/vendor/tenders/page.tsx))**:
  - Search (`q` with 400 ms debounce), Open / Answered / Closed segments with counts, tender cards with request no, role, positions, deadline/status chips, `CvSquares`, `"n of N CVs"`, and `"Show more"` pagination.
- **T2 `/vendor/tenders/[invitationId]` ([page.tsx](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/app/vendor/tenders/[invitationId]/page.tsx))**:
  - Deadline card (time text, formatted date/time, batch, CV limit + `CvSquares`), Your CVs list with inline Withdraw confirm and Replace link (`?replace=<candidateId>`), brief with L6 notice and LTR block when English brief is viewed in Arabic, Accept, Decline sheet (API reasons + textarea for `OTHER`), sticky `"Send a CV"` CTA, after-deadline state, and `?sent=` toast + highlight.
- **T3 `/vendor/tenders/[invitationId]/cv` ([page.tsx](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/app/vendor/tenders/[invitationId]/cv/page.tsx))**:
  - File drop/choose showing only the chosen file card (name, size, `"Change file"`), R22 fields and privacy help text, `?replace=` prefill (name/nationality kept, email/mobile cleared), client type/size/field checks, top focusable `role="alert"` error summary linking to invalid fields (`aria-invalid`), exact API error code/message display, sticky Cancel / Send CV bar.
- **T4 `/vendor/tenders/cvs` ([page.tsx](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/app/vendor/tenders/cvs/page.tsx))**:
  - All CVs across tenders with status filter pills driven by `statusCounts` and links to each tender.

## Components reused & files removed
- Reused: `CvSquares`, `useVendorPortal`, `TONE_CHIP_CLASSES`, `lib/sourcing/api.ts` & `types.ts`, `@/components/ui/*` (`Badge`, `Button`, `Input`, `Label`, `Sheet`, `Skeleton`, `Textarea`), `lucide-react`, `sonner`.
- Removed: `app/vendor/requisitions/page.tsx`, `app/vendor/requisitions/[id]/page.tsx`, `components/oms/vendor-portal/VendorRequisitionsWorkspace.tsx`, `VendorRequisitionDetailWorkspace.tsx`, `VendorSubmissionsWorkspace.tsx` (covered by `next.config.ts` permanent redirects).

## Test Results
| ID | Description | Result | Evidence |
| --- | --- | --- | --- |
| F-V2 | Open tender, accept, send 2 CVs, see duplicate message, withdraw one | PASS | `docs/evidence/vendor-portal/vu2-t2-cv-squares.png` |
| F-V3 | Bad email focuses top error summary; link focuses `#cv-email` with `aria-invalid="true"` (Arabic 390 px) | PASS | `docs/evidence/vendor-portal/vu2-t3-error-summary-ar.png` |

## Verification Commands
- `npx playwright test e2e/vendor-portal-vu2.spec.ts -g "F-V2" --project=chromium --workers=1 --retries=0 --trace=off --reporter=line` -> `1 passed (2.4m)`
- `npx playwright test e2e/vendor-portal-vu2.spec.ts -g "F-V3" --project=chromium --workers=1 --retries=0 --trace=off --reporter=line` -> `1 passed (1.5m)`
- `npx eslint ...` -> 0 errors (3 `react-hooks/exhaustive-deps` warnings on `lang` in `useCallback` so language switch reloads API data)
- `npx tsc --noEmit` -> `TSC_VU2_OK` (0 errors in VU2 files)

## Contract gaps / Differences / Open questions
- **Contract gaps**: None.
- **Differences**: `GET /vendor/sourcing/invitations/:id` `candidates[]` does not return `nationalityCode`, so `?replace=<candidateId>` pre-fills `fullName` and clears `email`/`mobile`, leaving nationality selectable if `nationalityCode` is absent.
- **Open questions**: None.
