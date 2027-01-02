PASS
Run from docs/EMAIL-STUDIO-RUNBOOK.md

## EM8 — HR version: back end

### Required Evidence

BRANCHES: oms-backend v5-requisition, oms-prod-dev Page-cleanup-and-grouping-v1
SQL: mail-02-hr-permissions.sql grids — Grid 1: `[{"database_name":"DIEZ-BUILD-DB","grants_added":5}]`; Grid 2: `EMAIL_LOG_VIEW` (`HR`, `PLATFORM_OWNER`, `SUPER_ADMIN`), `EMAIL_MANAGE` (`HR`, `PLATFORM_OWNER`, `SUPER_ADMIN`), `EMAIL_TEMPLATE_EDIT` (`HR`, `PLATFORM_OWNER`, `SUPER_ADMIN`), `PLATFORM_EMAIL_MANAGE` (`PLATFORM_OWNER`).
HR ALLOWED: `GET /email/map` (200), `GET /platform/email/templates` (200, 11 templates), `GET /platform/email/assets` (200), `GET /email/log` (200), `GET /email/announcements` (200), `POST /platform/email/variants/:variantId/drafts` (201), `PATCH /email/versions/:versionId/autosave` (200, `label: "Saved"`, `savedAt` present; 2nd call within 2s → 429), `GET /email/versions/:versionId/changes` (200), `POST /email/variants/:variantId/start-arabic` (201), `POST /email/announcements` (201, `ANN_2026_12_30_ZZ_E2E_SUMMER_UPDATE`), `PATCH /platform/email/versions/:versionId` with `image` block passed the `EMAIL_MANAGE` permission gate (returned 400 only for unknown placeholder `{{expiryMinutes}}` in test payload, not 403).
HR REFUSED: `GET /platform/email/senders` (403), `GET /platform/email/routes` (403), `GET /platform/email/layouts` (403), `POST /platform/email/versions/:id/switch-to-html` (403), `GET /platform/email/overview` (403), `PATCH /platform/email/versions/:versionId` with `raw_html` block (403), `PATCH /platform/email/versions/:versionId` with raw `html` field (403), `POST /email/brand` unreadable contrast `#eeeeee` (400).
MAP: areas 4, emails 11, timing chips 2 (`sourcing.reminder_hours` → owning setting `sourcing.reminder_hours` / permission `SOURCING_SETTINGS_MANAGE`, `vendor.doc_expiry_days` → owning setting `vendor.doc_expiry_reminder_days` / permission `VENDOR_DOCUMENT_REQUIREMENTS_MANAGE`).
TIMING: changed through `sourcing.reminder_hours` = yes (200, DB verified `[72,24]`, restored afterward); without its permission → 403 `TIMING_PERMISSION_REQUIRED` ("Ask Procurement to change this").
CHANGES: "Subject: 'Your Verification Code — {{roundName}}' → 'Your verification code for DIEZ employee data — updated for review and testing length check'"; blockers `["The vendor name must stay in this email","The batch name must stay in this email","The verification code must stay in this email","The expiry minutes must stay in this email"]`; warnings `["Subject is over 70 characters","A button has no link","No Arabic version yet"]`.
ARABIC START: blocks copied 3, marked translate = yes (`markedTranslate: 3`, `allTextMarked: true`).
NO ZZ_E2E IN APP TEXT: 0 (replaced `ZZ_E2E_NEWS` placeholder in `oms-prod-dev/app/app/platform/email/templates/page.tsx` with `MONTHLY_UPDATE`; remaining `ZZ_E2E` hits in `oms-prod-dev` are only in `__tests__/*.test.tsx`, and in `oms-backend/src` are only internal test-support/e2e-cache guards, not user-facing app text).
ROUTE CHANGES: +9 `/api/v1/email/*` routes (`GET /email/announcements`, `GET /email/log`, `GET /email/map`, `GET /email/versions/:versionId/changes`, `PATCH /email/versions/:versionId/autosave`, `POST /email/announcements`, `POST /email/brand`, `POST /email/variants/:variantId/start-arabic`, `PUT /email/map/timing/:chipKey`); updated permission on `/platform/email/assets`, `/platform/email/broadcasts*`, `/platform/email/templates/:code/enabled`, `/platform/email/templates/:id/variants`, `/platform/email/variants/:variantId` from `PLATFORM_EMAIL_MANAGE` to `EMAIL_MANAGE` (baseline updated: 691 routes, 532 OpenAPI paths).
PRE-PUSH: pnpm run verify:structure passes = yes (architecture, build, 691-route baseline match, 0 new circular dependencies, 1444 passed / 0 failed / 1446 total).
COMMIT: oms-backend `44f847c`, oms-prod-dev `af7e046`.
POST-PURGE REPORT: No test data found (`rows_found: 0`, `blocking_links: 0`).

### Bugs Found and Fixed During Live Verification
- `compileBlocksToHtml` (`oms-backend/src/modules/mail/mail-cleaner.ts`): guarded `escapeAttrText` against `undefined` and emitted `href="#"` when a button block has no `linkVar` yet, preventing 500/400 crashes during draft autosave.
- `mail-hr-labels.ts`: corrected `owningPermission` codes to match `masters.tbl_Permissions` (`SOURCING_SETTINGS_MANAGE` and `VENDOR_DOCUMENT_REQUIREMENTS_MANAGE`).
- `mail-hr.service.ts`: fixed `updateTiming` to `MERGE` `sourcing.tbl_Sourcing_Settings` using its actual columns (`modified_at`, `modified_by`).
- `mail-templates.controller.ts` & `mail-templates.service.ts`: introduced `'full' | 'manage' | 'edit'` access levels so `EMAIL_MANAGE` allows all block types except `raw_html`, while `EMAIL_TEMPLATE_EDIT`-only keeps narrow edit-only limits.
