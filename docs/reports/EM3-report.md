PASS
Run from docs/EMAIL-STUDIO-RUNBOOK.md

# EM3 — Templates, layouts and assets (API)

Date: 2026-12-30
Database: `DIEZ-BUILD-DB`
Backend commit: `4c18229` (`festival-themes`)

## REQUIRED EVIDENCE

```
PUBLISH CHECKS: missing required variable → "Missing required variable(s): fullUrl"; unknown placeholder → "{{vendorNme}} isn't a variable of this email. Did you mean {{vendorName}}?"
FROZEN: change of a published version → "A published or archived email version can't be changed; make a new version."
ROLL BACK: archived version published again = yes (v1=PUBLISHED, v2=ARCHIVED); history shows who and note = yes (v1Note="Initial v1 publish", hasDiff=true)
VARIANTS LIVE: userType -> ZZ_UT (true); roleBeatsUserType -> ZZ_ROLE (true); orgBeatsAll -> ZZ_ORG (true)
EDIT-ONLY PERMISSION: allowed [GET /platform/email/templates (SYSTEM), GET /platform/email/templates/:id (SYSTEM), POST /platform/email/variants/:variantId/drafts (BLOCKS), PATCH /platform/email/versions/:versionId (heading/text/button/subject only), POST /platform/email/versions/:versionId/publish, GET /platform/email/variants/:variantId/history, POST /platform/email/templates/:code/preview, POST /platform/email/templates/:code/send-test]; refused [broadcast template detail → 403 "You can only access system email templates.", raw HTML save → 403 "You do not have permission to edit raw HTML.", image block → 403 "Block type \"image\" cannot be changed with edit-only access.", raw_html block → 403 "Block type \"raw_html\" cannot be changed with edit-only access."]
ARABIC: preview dir="rtl" lang="ar" = yes (hasRtl=true, hasLangAr=true); falls back to English when missing = yes (usedFallback=true, resolvedLang="en")
ROUTE CHANGES: +20 routes (654 → 674; OpenAPI 498 → 517): GET /platform/email/templates, GET /platform/email/templates/:id, POST/DELETE /platform/email/templates/broadcast(/:id), POST /platform/email/templates/:code/enabled, POST /platform/email/templates/:id/variants, PATCH /platform/email/variants/:variantId, POST /platform/email/variants/:variantId/drafts, PATCH /platform/email/versions/:versionId, POST /platform/email/versions/:versionId/switch-to-html, POST /platform/email/versions/:versionId/publish, GET /platform/email/variants/:variantId/history, POST /platform/email/versions/:versionId/rollback, POST /platform/email/templates/:code/preview, POST /platform/email/templates/:code/send-test, GET /platform/email/layouts, POST /platform/email/layouts/:layoutId/versions, GET/POST /platform/email/assets, POST /platform/email/assets/:assetId/active (baseline updated)
COMMIT: 4c18229
POST-PURGE REPORT: No test data found
```

## Notes
- Caught and fixed `auth.tbl_Users` column mismatch (`DisplayName` → `COALESCE(NULLIF(LTRIM(RTRIM(CONCAT(first_name, N' ', last_name))), N''), Username)`) during live DB verification.
- Verified `TR_MailVer_Frozen` trigger directly against `DIEZ-BUILD-DB`.
- All `ZZ_E2E_EM3_TPL` rows, variants, and versions were removed via `qa.usp_E2E_Purge @mode = 'DELETE'` and verified clean (`No test data found`).
