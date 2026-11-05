# DIEZ OMS — Self-Service Acceptance

Generated: 2026-11-05T07:11:20.504Z

## Automated stage results

| Stage | Status | Evidence |
|---|---|---|
| SS13_Preflight | PASS | docs\evidence\self-service\SS13_Preflight.log |
| Frontend_TypeScript | FAIL | docs\evidence\self-service\Frontend_TypeScript.log |
| Frontend_Build | FAIL | docs\evidence\self-service\Frontend_Build.log |
| Self_Service_Playwright | FAIL | docs\evidence\self-service\Self_Service_Playwright.log |
| Backend_Configuration | FAIL | Not available |

Stages passed: 1

Stages failed: 4

Stages not proven: 0

## Acceptance P1–P30

A passing build or isolated test does not prove the complete acceptance criterion. Review the detailed test evidence before changing any result to PASS.

| ID | Check | Status |
|---|---|---|
| P1 | Employee system role and SELF restrictions | NOT PROVEN |
| P2 | Portal user lifecycle | NOT PROVEN |
| P3 | Employee role link enforcement | NOT PROVEN |
| P4 | Idempotent backfill | NOT PROVEN |
| P5 | Invitation and login lifecycle | NOT PROVEN |
| P6 | Employee isolation matrix | NOT PROVEN |
| P7 | Employee-only permission isolation | NOT PROVEN |
| P8 | HR plus Employee union | NOT PROVEN |
| P9 | Own profile visibility and masking | NOT PROVEN |
| P10 | Whitelisted self-edit and version history | NOT PROVEN |
| P11 | Photo and document verification | NOT PROVEN |
| P12 | Original OMS menu parity | NOT PROVEN |
| P13 | Menu resolver unit cases | NOT PROVEN |
| P14 | Hidden menus and route authorization | NOT PROVEN |
| P15 | Navigation edits and immediate refresh | NOT PROVEN |
| P16 | Administrator lockout protection | NOT PROVEN |
| P17 | Menu registry synchronization | NOT PROVEN |
| P18 | Roles and Permissions screen | NOT PROVEN |
| P19 | Permission-class guardrails | NOT PROVEN |
| P20 | Permission and menu audit history | NOT PROVEN |
| P21 | Immediate effective permission updates | NOT PROVEN |
| P22 | User access explanation | NOT PROVEN |
| P23 | Approval task isolation and decisions | NOT PROVEN |
| P24 | Portal access administration | NOT PROVEN |
| P25 | Session invalidation | NOT PROVEN |
| P26 | Self-service data presentation | NOT PROVEN |
| P27 | Responsive layouts | NOT PROVEN |
| P28 | Accessibility and RTL | NOT PROVEN |
| P29 | Existing OMS regression suites | NOT PROVEN |
| P30 | Performance measurements | NOT PROVEN |

## Outstanding evidence

The full SS13 report still requires:

- Verification of every P1–P30 check against the development system.
- Real backend permission and database results.
- Real-user menu baseline comparisons.
- Current login and self-service isolation evidence.
- Playwright outputs and screenshots for all applicable checks.
- Security, performance and regression evidence.
- Git diff, commit history and changes outside the defined modules.
- SS-prefixed test data cleanup through approved APIs.

No skipped or unexecuted check is counted as PASS.