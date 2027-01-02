PASS
Run from docs/EMAIL-STUDIO-RUNBOOK.md

# EM2 — Senders

Date: 2026-12-30
Database: `DIEZ-BUILD-DB`
Backend commit: `ba94a21` (`festival-themes`)

## REQUIRED EVIDENCE

```
SMTP: fake server received from, reply-to, subject and CID images = yes (from=noreply@diez.test, replyTo=hr@diez.test, subject="[Test] CID Check", Content-ID: <logo-1>)
GRAPH: fake endpoint called with mailbox s***r@diez.test and the message = yes (POST /users/sender%40diez.test/sendMail, subject="[Test] Graph Check", providerMessageId=graph-req-123)
SECRET: in API responses = 0; in logs = 0; missing variable message = "The variable MAIL_ZZ_MISSING_VAR isn't set on this server"
ROUTES: category SOURCING → sender ZZ_E2E_SENDER_B used = yes; no route (INTAKE) → default ZZ_E2E_SENDER_A = yes
SEND TEST: to own address only = yes (caller@diez.test); 11th in an hour refused = yes (HTTP 429 "You can send at most 10 test emails per hour. Please try again later.")
REAL SENDER: not configured (no SMTP/Graph environment variables set; only MAIL_FROM present)
ROUTE CHANGES: +11 routes (643 → 654; OpenAPI 489 → 498): GET/POST /platform/email/senders, PATCH /platform/email/senders/:id, POST /platform/email/senders/:id/active, POST /platform/email/senders/:id/default, POST /platform/email/senders/:id/test-connection, POST /platform/email/senders/:id/send-test, GET /platform/email/senders/:id/dns, GET /platform/email/routes, PUT/DELETE /platform/email/routes/:category (baseline updated)
COMMIT: ba94a21
POST-PURGE REPORT: No test data found
```

## Notes
- **Packages installed (exact, ≥2 weeks old, CJS-compatible):** `nodemailer@10.6.7`, `@azure/msal-node@7.2.4`. Minimal ambient declaration added for `nodemailer` in `src/modules/mail/types.d.ts`.
- **Platform dashboard mail health:** `platform.service.ts` now reads the default active sender's `last_test_result` and `last_test_at`, plus counts `mail.tbl_Message` rows with `status = 'FAILED'` in the last 24 hours (`failures24h`).
- **Tests run:** `mail-em2.spec.ts` (4/4 passed) against real local fake SMTP (`net.createServer`) and fake Graph (`http.createServer`), plus live `DIEZ-BUILD-DB` route/sender/missing-variable/purge check.
