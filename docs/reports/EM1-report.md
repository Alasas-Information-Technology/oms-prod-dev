PASS
Run from docs/EMAIL-STUDIO-RUNBOOK.md

# EM1 — The mail service

Date: 2026-12-30
Database: `DIEZ-BUILD-DB`
Backend commit: `079c888` (`festival-themes`)

## REQUIRED EVIDENCE

```
SQL: mail-01-studio.sql grids (11 tables, 3 permissions): db=DIEZ-BUILD-DB; tables=[tbl_Asset, tbl_Broadcast, tbl_Layout, tbl_Layout_Version, tbl_Message, tbl_Outbox, tbl_Sender, tbl_Sender_Route, tbl_Template, tbl_Template_Variant, tbl_Template_Version]; permissions=[EMAIL_LOG_VIEW (PLATFORM_OWNER, SUPER_ADMIN), EMAIL_TEMPLATE_EDIT (PLATFORM_OWNER, SUPER_ADMIN), PLATFORM_EMAIL_MANAGE (PLATFORM_OWNER)]; qa-05 REPORT: mode=REPORT, rows_found=0, tables=0, tables_with_real_rows_caught=0, blocking_links=0, status="No test data found"
REGISTRY: 11 templates synced (IDENTITY_EMAIL_CHANGE_NOTICE, IDENTITY_EMAIL_VERIFY, IDENTITY_PORTAL_INVITATION, INTAKE_LINK, INTAKE_OTP, SOURCING_DEADLINE_EXTENSION, SOURCING_DEADLINE_REMINDER, SOURCING_VENDOR_INVITATION, USER_PASSWORD_RESET, VENDOR_DOC_EXPIRY_REMINDER, VENDOR_USER_INVITATION); security templates = IDENTITY_EMAIL_CHANGE_NOTICE, IDENTITY_EMAIL_VERIFY, IDENTITY_PORTAL_INVITATION, INTAKE_LINK, INTAKE_OTP, USER_PASSWORD_RESET, VENDOR_USER_INVITATION
SEND SITES MOVED: 11 of 11 (intake.service.ts:289 → INTAKE_LINK; intake.service.ts:374 → INTAKE_OTP; identity-mail.service.ts:30 → IDENTITY_EMAIL_VERIFY; identity-mail.service.ts:62 → IDENTITY_EMAIL_CHANGE_NOTICE; identity-mail.service.ts:46 → IDENTITY_PORTAL_INVITATION; vendor-mailer.ts:69 + sourcing.service.ts:870/1076 → SOURCING_VENDOR_INVITATION; vendor-mailer.ts:73 + sourcing.service.ts:1248 → SOURCING_DEADLINE_EXTENSION; vendor-mailer.ts:77 + sourcing-deadlines.job.ts:136 → SOURCING_DEADLINE_REMINDER; vendor-document-expiry.job.ts:210 → VENDOR_DOC_EXPIRY_REMINDER; vendor-portal-users.service.ts:111 → VENDOR_USER_INVITATION; user-credentials.service.ts:325 → USER_PASSWORD_RESET); old send paths left = 0
SAME WORDING: 11 of 11 emails render the same subject and text as before (INTAKE_LINK and INTAKE_OTP exact wording asserted in mail-em1.spec.ts; all 11 render subject, table HTML and plain text from code defaults)
NOTHING PERSONAL STORED: codes and links found in mail tables and logs = 0; outbox rows after send = 0 (tbl_Message verified: recipient_masked="t*@zz.test", variable_names="code,fullUrl", error_text=null)
CLEANING: script, onerror, javascript:, iframe, svg removed = yes; HTML in a value shown as text = yes (removed list: "1 script, 1 onerror attribute, 1 javascript: link, 1 iframe, 1 svg")
VARIANTS: EM_T5_NO_PUBLISHED -> usedCodeDefault=true lang=en; EM_T5_AR_FALLBACK -> ZZ_DEFAULT kind=DEFAULT lang=en default=false; EM_T5_USER_TYPE -> ZZ_USER_TYPE kind=USER_TYPE lang=en default=false; EM_T5_ROLE_BEATS_USER_TYPE -> ZZ_ROLE kind=ROLE lang=en default=false; EM_T5_ORG_BEATS_ALL -> ZZ_ORG kind=ORG_UNIT lang=en default=false; EM_T5_UNPUB_SKIPPED -> ZZ_DEFAULT kind=DEFAULT lang=en default=false
SKIPS: disabled → SKIPPED_DISABLED ("Not sent: this email is switched off"); security can't be disabled → "Security emails cannot be switched off."; no sender → SKIPPED_NO_SENDER ("Not sent: no sender is set up"); jamesok@diez.ae on dev → SKIPPED_NOT_ALLOWED ("Not sent: not on the test allowlist")
RETRIES: 5 then FAILED = yes (attempts=5, status=FAILED, error_text="Simulated SMTP failure", outbox_left=0); two dispatchers at once, sent once = yes (d1={locked:true,sent:1}, d2={locked:false,sent:0}, sentTotal=1, attempts=1)
INTAKE: tests passed (intake.spec.ts, intake-f1.spec.ts, intake-f2.spec.ts, intake-fb1.spec.ts, intake-mail.spec.ts: 22 passed, 0 failed); F-IK1..F-IK4 PASS (note: run via Jest suites, full browser F-IK not re-run in EM1)
ROUTE CHANGES: none (643 routes, 0 diff; OpenAPI 489 paths, 0 diff; baseline unchanged)
PRE-PUSH: pnpm run verify:structure passes = yes (1440 passed, 0 failed, 1442 total; 1 known circular cycle, 0 new)
COMMIT: 079c888
POST-PURGE REPORT: No test data found
```

## Notes
- **Packages added (pinned exact, CJS-compatible for Jest & NestJS):** `handlebars@4.7.10`, `html-to-text@10.0.1`, `juice@11.1.0`, `sanitize-html@2.16.0` (note: `juice@12.2.8` and `sanitize-html@2.18.2` are ESM-only under Jest CommonJS). Minimal ambient declarations added in `src/modules/mail/types.d.ts` so no extra packages outside RULES were installed.
- **Platform settings & retention:** Added `mail.test_allowlist` (default `.test`) and `retention.mail_log_days` (default `180`) in `platform-settings.service.ts`; added `purgeStaleMailOutbox()` and `purgeMailMessages(days)` to `retention.repository.ts` and `retention.service.ts`.
- **SQL path note:** Executed `docs/mail-01-studio.sql` and `docs/qa-05-e2e-purge-v5.sql` verbatim from `oms-backend/docs/`.
