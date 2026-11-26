# VU1 Report — Vendor Portal Shell, Language, Home, Notifications, Preferences & Help

## What was built
- **Language & RTL Layer (`lib/vendor-portal/i18n.tsx`, `messages/vendor/en.json`, `ar.json`, `app/layout.tsx`)**:
  - `IBM_Plex_Sans_Arabic` (`--font-arabic`) loaded via `next/font/google` on `<html>`.
  - `VendorPortalProvider` resolves initial language from `GET /vendor/portal/me` (rule L1 browser fallback via `Accept-Language`), sets `<html lang dir>` and Arabic font stack immediately on switch without reload, guards against stale `/me` responses (`langSeqRef`), and persists via `PUT /vendor/portal/me/preferences`.
  - All spec 4.3 keys included word-for-word in `messages/vendor/en.json` and `messages/vendor/ar.json`.
- **API Proxy & Client (`app/api/vendor/[...path]/route.ts`, `lib/api/backend-proxy.ts`, `lib/vendor-portal/types.ts`, `lib/vendor-portal/api.ts`)**:
  - Proxy forwards `GET/POST/PUT/DELETE /api/vendor/*` to `/api/v1/vendor/*`, passes `Accept-Language`, and forwards `Content-Language`.
  - Typed frozen spec 7.1 contracts in `lib/vendor-portal/types.ts` and client helpers on `@/lib/api/axios` in `lib/vendor-portal/api.ts`.
- **Vendor Shell & Redirects (`components/vendor-portal/VendorShell.tsx`, `app/vendor/layout.tsx`, `app/globals.css`, `next.config.ts`)**:
  - `--field-border: #8F8A80` added to `app/globals.css`.
  - 56px app bar (vendor initials avatar opening Account `Sheet`, DIEZ logo + `"Supplier portal"`, bell with unread badge), `<1024px` bottom bar with safe-area padding, `>=1024px` start rail showing only live `me.modules` tabs, centered `720px` content column, Account sheet (`Users` shown only for `isVendorAdmin`, English/العربية immediate switch, Sign out).
  - All 12 permanent redirects from spec section 3 added to `next.config.ts`. `/vendor/onboarding/[onboardingId]/documents` remains functional inside the new shell.
- **Screens**:
  - `H1` (`app/vendor/page.tsx`, `app/vendor/needs-you/page.tsx`, `components/vendor-portal/CvSquares.tsx`): greeting, Needs-you (up to 3 cards + `"See all n"`, empty state), Open tenders horizontal scroller with `CvSquares`.
  - `A5` (`app/vendor/notifications/page.tsx`): paginated list, `"New"` dot/badge, `"Mark all read"`, click marks read and navigates to target route.
  - `A6` (`app/vendor/account/preferences/page.tsx`): language toggle and email notifications switch.
  - `A7` (`app/vendor/help/page.tsx`): DIEZ procurement phone/email/hours with copy-to-clipboard buttons.

## Components reused
- `@/components/ui/button`, `@/components/ui/badge`, `@/components/ui/sheet`, `@/components/ui/skeleton`, `@/components/ui/switch`, `@/components/ui/label`, `@/lib/api/axios`, `@/lib/api/backend-proxy`, `@/lib/utils` (`cn`), `lucide-react`, `sonner` (`toast`).

## Files removed (demo-backed pages & unused workspace components)
- Pages: `app/vendor/contracts/`, `app/vendor/documents/`, `app/vendor/history/`, `app/vendor/profile/`, `app/vendor/rates/`, `app/vendor/support/`, `app/vendor/submissions/` (including `history/` and `[id]/interview/`), `app/vendor/onboarding/page.tsx`.
- Components (`components/oms/vendor-portal/`): `VendorDashboardWorkspace.tsx`, `VendorContractsWorkspace.tsx`, `VendorComplianceDocumentsWorkspace.tsx`, `VendorOnboardingIndexWorkspace.tsx`, `VendorProfileWorkspace.tsx`, `VendorRateCardsWorkspace.tsx`, `VendorSupportWorkspace.tsx`, `VendorInterviewResponseWorkspace.tsx`.
- Note: `getVendorRateCards` and `getVendorContracts` in `lib/demo-data/queries.ts` were retained because internal `components/oms/requests/foundation/` still imports them.

## Test Results
| ID | Description | Result | Evidence |
| --- | --- | --- | --- |
| F-V1 | Shell live tabs, English/Arabic 390px screenshots, `lang="ar"` + `dir="rtl"`, reload persistence, RTL mirrored back arrow | PASS | `docs/evidence/vendor-portal/vu1-home-en.png`, `vu1-home-ar.png` |
| F-V9 | `/vendor/requisitions` permanent `308` redirect to `/vendor/tenders` | PASS | Playwright `request.get` |

## Verification Commands
- `npx playwright test e2e/vendor-portal-vu1.spec.ts --project=chromium --workers=1 --retries=0 --trace=off --reporter=line` -> `2 passed (1.1m)`
- `npx eslint app/api/vendor/[...path]/route.ts app/vendor/layout.tsx app/vendor/page.tsx app/vendor/needs-you/page.tsx app/vendor/notifications/page.tsx app/vendor/account/preferences/page.tsx app/vendor/help/page.tsx components/vendor-portal/CvSquares.tsx components/vendor-portal/VendorShell.tsx lib/vendor-portal/types.ts lib/vendor-portal/api.ts lib/vendor-portal/i18n.tsx lib/api/backend-proxy.ts e2e/vendor-portal.setup.ts e2e/vendor-portal-vu1.spec.ts` -> 0 errors, 0 warnings
- `npx tsc --noEmit` -> 0 errors in VU1 files (pre-existing errors remain in `employees/`, `budget/`, `rating.tsx`, `processing-trace.test.tsx`, and stale `.next/types/validator.ts` entries for removed demo pages)

## Contract gaps / Differences / Open questions
- **Contract gaps**: None.
- **Differences**: None.
- **Open questions**: None.
