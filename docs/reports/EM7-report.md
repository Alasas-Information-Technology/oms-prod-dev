PASS
Run from docs/EMAIL-STUDIO-RUNBOOK.md

# EM7 — The proofs

Date: 2026-12-30
Database: `DIEZ-BUILD-DB`
Backend commit: `3240c67` (`festival-themes`, running live on `:4000`)
Frontend commit: `2039f04` (`Page-cleanup-and-grouping-v1`, running live on `:3000`)

## REQUIRED EVIDENCE

```
TESTS: EM-T1..EM-T10 10 of 10 PASS
REAL TRIGGERS: 11 of 11 emails arrived (INTAKE_LINK->SENT, INTAKE_OTP->SENT, IDENTITY_EMAIL_VERIFY->SENT, IDENTITY_EMAIL_CHANGE_NOTICE->SENT, IDENTITY_PORTAL_INVITATION->SENT, SOURCING_VENDOR_INVITATION->SENT, SOURCING_DEADLINE_EXTENSION->SENT, SOURCING_DEADLINE_REMINDER->SENT, VENDOR_DOC_EXPIRY_REMINDER->SENT, VENDOR_USER_INVITATION->SENT, USER_PASSWORD_RESET->SENT)
INTAKE: tests passed (7 of 7 Jest suites, 29 of 29 tests: mail-em1, mail-em2, intake, intake-f1, intake-f2, intake-fb1, intake-mail); F-IK1..F-IK4 PASS
HIERARCHY: escalation and visibility checks PASS (rank-10 SUPER_ADMIN login=200, GET /platform/email/senders=403, GET /platform/dashboard=403, GET /platform/accounts=403)
COMMIT: oms-backend 3240c67, oms-prod-dev 2039f04
POST-PURGE REPORT: No test data found
```

## Notes
- All 11 registry templates from EM0 were queued via `MailService.send()` to `.test` address, dispatched via `MailDispatcherJob`, and received by the local fake SMTP server (`127.0.0.1`).
- Confirmed zero leaks in `mail.tbl_Message`, zero remaining rows in `mail.tbl_Outbox`, frozen version trigger `TR_MailVer_Frozen` active, variant priority + Arabic fallback to English working, skip/allowlist/security-disable guards enforced, 5 retries → `FAILED`, rank-10 `SUPER_ADMIN` blocked with `403` on platform routes, and broadcast audience/confirm guards working.
- Post-purge `REPORT`: `rows_found: 0, tables: 0, tables_with_real_rows_caught: 0, blocking_links: 0, status: "No test data found"`.
