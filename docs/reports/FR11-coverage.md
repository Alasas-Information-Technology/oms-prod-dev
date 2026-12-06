# FR11 Coverage Matrix

Acceptance matrix coverage for Requisition Flow Revision 2 per Spec Section 12 and Section 15.8.
Includes inherited suites from `REQUISITION-E2E-DRAFT-TO-HR.md`.

---

## 1. Spec Section 12: Baseline Acceptance Matrix

### 12.1 Wizard and Drafts (W)

| ID | Scenario | Status | Test File & Name / Revision 2 Note |
| :--- | :--- | :--- | :--- |
| **W1** | Open New request creates 1 draft, step 1, prefix-YYYY-NNNN, 1 empty line | **COVERED** | `oms-prod-dev/e2e/request-flow-wizard.spec.ts`<br>`W1: New request creates one draft, step 1, one empty line` |
| **W2** | Step 1 limits gate Continue with plain message | **COVERED** | `oms-prod-dev/e2e/request-flow-wizard.spec.ts`<br>`W2: Step 1 limits keep Continue off with a plain message` |
| **W3** | No example chips on Step 1 | **COVERED** | `oms-prod-dev/e2e/request-flow-wizard.spec.ts`<br>`W3: Step 1 shows no example chips` |
| **W4** | Headcount inputs set resources | **COVERED** | `oms-prod-dev/e2e/request-flow-wizard.spec.ts`<br>`W4: Resources input sets headcount and adjusts value (replaced count cards)` |
| **W5** | Steps gate Continue; Back keeps answers | **REPLACED BY W-B** | Replaced by Revision 2 4-step wizard (Spec 15.8 W-B).<br>Covered in `oms-prod-dev/e2e/request-flow-four-steps.spec.ts`<br>`Brain step: 8 questions on 1 screen, Continue enabled after 7 required answers, index ticks` |
| **W6** | Autosave and resume | **COVERED** | `oms-prod-dev/e2e/request-flow-wizard.spec.ts`<br>`W6: Autosave persists step and answers; refresh resumes` |
| **W7** | Change an answer replaces stored value | **COVERED** | `oms-prod-dev/e2e/request-flow-wizard.spec.ts`<br>`W7: Changing an answer replaces the stored value` |
| **W8** | Deactivated option marked & blocks advice | **COVERED** | `oms-prod-dev/e2e/request-flow-wizard.spec.ts`<br>`W8: Deactivated option is marked, listed in Review, and blocks advice` |
| **W9** | Review shows server brief, Edit returns | **COVERED** | `oms-prod-dev/e2e/request-flow-wizard.spec.ts`<br>`W9: Review shows the server brief and every Edit returns to its step and back` |
| **W10** | Suggested answers held until confirmed | **REPLACED BY F-1** | Replaced by Floating Suggestions Panel (Spec 15.8 F-1).<br>Covered in `oms-prod-dev/e2e/request-flow-four-steps.spec.ts`<br>`Floating suggestions panel: Apply, Replace, Dismiss, bottom sheet at 390px` |
| **W11** | Keyboard and touch (44px, no hover-only) | **COVERED** | `oms-prod-dev/e2e/request-flow-wizard.spec.ts`<br>`W11: Cards are keyboard operable, 44 px and never hover-only` |
| **W12** | 390px viewport progress bar & no scroll | **COVERED** | `oms-prod-dev/e2e/request-flow-wizard.spec.ts`<br>`W12: 390 px shows a progress bar and never scrolls sideways` |
| **W13** | Role search filters, copies title | **COVERED** | `oms-prod-dev/e2e/request-flow-wizard.spec.ts`<br>`W13: Role search filters, needs a real designation, and copies the title` |
| **W14** | Inactive master rows rejected | **COVERED** | `oms-prod-dev/e2e/request-flow-wizard.spec.ts`<br>`W14: Inactive master rows are not offered and are rejected` |

---

### 12.2 Brief Reader / Extractor (E)

| ID | Scenario | Status | Test File & Name |
| :--- | :--- | :--- | :--- |
| **E1** | Demo text extracts situation, speed, duration | **COVERED** | `oms-backend/src/modules/requisition/request-flow/tests/brief-extractor.spec.ts`<br>`E1: extracts surge, within_days, m1_3 from demo text` |
| **E2** | Headcount words ("3 developers") | **COVERED** | `oms-backend/src/modules/requisition/request-flow/tests/brief-extractor.spec.ts`<br>`E2: extracts resources count from text` |
| **E3** | Duration phrase mapping | **COVERED** | `oms-backend/src/modules/requisition/request-flow/tests/brief-extractor.spec.ts`<br>`E3: maps weeks, months, days phrases to duration codes` |
| **E4** | Tie between options yields no suggestion | **COVERED** | `oms-backend/src/modules/requisition/request-flow/tests/brief-extractor.spec.ts`<br>`E4: tie between two options leaves question empty` |
| **E5** | Stateless extractor (< 50ms, no DB writes) | **COVERED** | `oms-backend/src/modules/requisition/request-flow/tests/brief-reader.integration.spec.ts`<br>`E5: stateless extractor executes in under 50ms with zero DB side effects` |
| **E6** | Prompt injection ignored | **COVERED** | `oms-backend/src/modules/requisition/request-flow/tests/brief-extractor.spec.ts`<br>`E6: prompt injection phrases treated as plain text` |
| **E7** | Role, level, location never suggested | **COVERED** | `oms-backend/src/modules/requisition/request-flow/tests/brief-extractor.spec.ts`<br>`E7: unextractable fields (role, level, location) never suggested` |

---

### 12.3 Advice (A)

| ID | Scenario | Status | Test File & Name |
| :--- | :--- | :--- | :--- |
| **A1** | Required answer missing -> 422 | **COVERED** | `oms-backend/src/modules/requisition/request-flow/advice/tests/advice.integration.spec.ts`<br>`A1: missing required answers throws 422 INCOMPLETE_REQUEST` |
| **A2** | Ranked route scores & comparison | **COVERED** | `oms-backend/src/modules/requisition/request-flow/advice/tests/advice.integration.spec.ts`<br>`A2: stub scores normalized and stored across all active routes` |
| **A3** | Asked equals recommended | **COVERED** | `oms-backend/src/modules/requisition/request-flow/advice/tests/advice.integration.spec.ts`<br>`A3: asked equals recommended sets headline without keep anyway` |
| **A4** | No route in mind (unbiased advice) | **COVERED** | `oms-backend/src/modules/requisition/request-flow/advice/tests/advice.integration.spec.ts`<br>`A4: no preferred route produces single recommendation headline` |
| **A5** | Unknown route code dropped in normalisation | **COVERED** | `oms-backend/src/modules/requisition/request-flow/advice/tests/advice.integration.spec.ts`<br>`A5: unknown route code dropped and logged in normalisation_json` |
| **A6** | Omitted routes get NULL score & ranked last | **COVERED** | `oms-backend/src/modules/requisition/request-flow/advice/tests/advice.integration.spec.ts`<br>`A6: omitted routes receive null score and are ranked last` |
| **A7** | Scores clamped between 0 and 100 | **COVERED** | `oms-backend/src/modules/requisition/request-flow/advice/tests/advice.integration.spec.ts`<br>`A7: score values clamped to 0..100 boundary` |
| **A8** | Model pick overruled if score mismatch | **COVERED** | `oms-backend/src/modules/requisition/request-flow/advice/tests/advice.integration.spec.ts`<br>`A8: recommendation changed if model pick differs from top score` |
| **A9** | Route tie breaking by display order | **COVERED** | `oms-backend/src/modules/requisition/request-flow/advice/tests/advice.integration.spec.ts`<br>`A9: score tie broken deterministically by catalog display_order` |
| **A10** | Invalid model output -> FAILED row, 503 | **COVERED** | `oms-backend/src/modules/requisition/request-flow/advice/tests/advice.integration.spec.ts`<br>`A10: unparseable output records FAILED and returns 503` |
| **A11** | Timeout and 429 retry handling | **COVERED** | `oms-backend/src/modules/requisition/request-flow/advice/tests/advice.integration.spec.ts`<br>`A11: timeout records FAILED; 429 retries once successfully` |
| **A12** | Max 4 reasons, currency dropped, tags stripped | **COVERED** | `oms-backend/src/modules/requisition/request-flow/advice/tests/advice.integration.spec.ts`<br>`A12: reasons sanitised (max 4, currency stripped, markup removed)` |
| **A13** | Prompt injection wrapped in manager_text | **COVERED** | `oms-backend/src/modules/requisition/request-flow/advice/tests/advice.integration.spec.ts`<br>`A13: prompt injection safely encapsulated in manager_text tags` |
| **A14** | Cache hit on identical input | **COVERED** | `oms-backend/src/modules/requisition/request-flow/advice/tests/advice.integration.spec.ts`<br>`A14: identical input within cache window returns cached advice` |
| **A15** | Input change marks advice stale -> 409 | **COVERED** | `oms-backend/src/modules/requisition/request-flow/advice/tests/advice.integration.spec.ts`<br>`A15: answer change invalidates cache and marks advice stale` |
| **A16** | Rate limiting (10/min, 30/day) -> 429 | **COVERED** | `oms-backend/src/modules/requisition/request-flow/advice/tests/advice.integration.spec.ts`<br>`A16: rate limit enforcement returns 429 with retry-after header` |
| **A17** | advice_enabled false -> 503 DISABLED | **COVERED** | `oms-backend/src/modules/requisition/request-flow/advice/tests/advice.integration.spec.ts`<br>`A17: advice disabled in settings returns 503 ADVICE_UNAVAILABLE` |
| **A18** | Zero secrets/pii in logs | **COVERED** | `oms-backend/src/modules/requisition/request-flow/advice/tests/advice.integration.spec.ts`<br>`A18: logs and envelopes contain zero api keys, need text or pii` |
| **A19** | Parallel calls deduplicated | **COVERED** | `oms-backend/src/modules/requisition/request-flow/advice/tests/advice.integration.spec.ts`<br>`A19: concurrent advice requests deduplicate to single evaluation` |
| **A20** | Model payload contains zero identifiers | **COVERED** | `oms-backend/src/modules/requisition/request-flow/advice/tests/advice.integration.spec.ts`<br>`A20: outbound prompt payload contains zero user or org identifiers` |

---

### 12.4 Choice and Submit (S)

| ID | Scenario | Status | Test File & Name / Revision 2 Note |
| :--- | :--- | :--- | :--- |
| **S1** | Follow advice (Route X) submit | **COVERED** | `oms-backend/src/modules/requisition/request-flow/tests/request-flow-submit.integration.spec.ts`<br>`S1: follows advice to submit route X with ACTIVE workflow instance` |
| **S2** | Keep asked route anyway (OVERRIDDEN) | **COVERED** | `oms-backend/src/modules/requisition/request-flow/tests/request-flow-submit.integration.spec.ts`<br>`S2: keeps preferred route with advice overruled note` |
| **S3** | Pick other route from list | **COVERED** | `oms-backend/src/modules/requisition/request-flow/tests/request-flow-submit.integration.spec.ts`<br>`S3: chooses alternative route from list` |
| **S4** | Submit when advice is unavailable | **COVERED** | `oms-backend/src/modules/requisition/request-flow/tests/request-flow-submit.integration.spec.ts`<br>`S4: submits with NO_ADVICE when advice provider disabled` |
| **S5** | Idempotency key replay & missing key | **COVERED** | `oms-backend/src/modules/requisition/request-flow/tests/request-flow-submit.integration.spec.ts`<br>`S5: enforces idempotency key requirements` |
| **S6** | Unresolvable approvers -> 422 ROUTE_UNRESOLVED | **COVERED** | `oms-backend/src/modules/requisition/request-flow/tests/request-flow-submit.integration.spec.ts`<br>`S6: unresolvable approvers throws 422 ROUTE_UNRESOLVED` |
| **S7** | Cost band calculation | **REPLACED BY B-2** | Replaced by Revision 2 exact grade selection (Spec 15.8 B-2).<br>Covered in `budget-draft.integration.spec.ts` (`B-2: exact grade cost requested`). |
| **S8** | Route F months cap | **REPLACED BY B-16** | Replaced by `budget_reserve_max_months` rule (Spec 15.8 B-16).<br>Covered in `budget-reservation.integration.spec.ts`. |
| **S9** | Route AI no estimate | **REPLACED BY B-12** | Replaced by Unbudgeted flow (Spec 15.8 B-12).<br>Covered in `budget-lifecycle.integration.spec.ts`. |
| **S10** | Missing salary combinations | **REPLACED BY B-3** | Replaced by Revision 2 grade error handling (Spec 15.8 B-3).<br>Covered in `budget-draft.integration.spec.ts`. |
| **S11** | Job family / Area persist | **COVERED** | `oms-backend/src/modules/requisition/request-flow/tests/request-flow-submit.integration.spec.ts`<br>`S11: persists job_family_id when area is specified` |
| **S12** | Engine failure rollback | **COVERED** | `oms-backend/src/modules/requisition/request-flow/tests/request-flow-submit.integration.spec.ts`<br>`S12: rolls back transaction if approval engine fails` |
| **S13** | Edit request after advice creates run 2 | **COVERED** | `oms-backend/src/modules/requisition/request-flow/tests/request-flow-submit.integration.spec.ts`<br>`S13: editing after advice increments run_no without data loss` |
| **S14** | Concurrent submit tabs | **COVERED** | `oms-backend/src/modules/requisition/request-flow/tests/request-flow-submit.integration.spec.ts`<br>`S14: concurrent submissions resolve safely with single success` |
| **S15** | Post-submit table invariants | **COVERED** | `oms-backend/src/modules/requisition/request-flow/tests/request-flow-submit.integration.spec.ts`<br>`S15: legacy approval tables untouched on submit` |
| **S16** | Grade combination resolution | **REPLACED BY B-1** | Replaced by Revision 2 Grade selector and salary limits (Spec 15.8 B-1).<br>Covered in `budget-draft.integration.spec.ts`. |

---

### 12.5 Approval by Route (C)

| ID | Scenario | Status | Test File & Name |
| :--- | :--- | :--- | :--- |
| **C1** | Route X 3-stage chain (LM, BO, People+Proc) | **COVERED** | `oms-backend/src/modules/requisition/request-flow/tests/approval-routing.integration.spec.ts`<br>`C1: route X resolves Line Manager, Budget Owner, then People + Procurement in parallel` |
| **C2** | Route F headcount chain (LM, BO, People) | **COVERED** | `oms-backend/src/modules/requisition/request-flow/tests/approval-routing.integration.spec.ts`<br>`C2: route F resolves Line Manager, Budget Owner, and People Team (no procurement)` |
| **C3** | Route AI technology chain | **COVERED** | `oms-backend/src/modules/requisition/request-flow/tests/approval-routing.integration.spec.ts`<br>`C3: route AI resolves Line Manager, Budget Owner, then Technology + Procurement in parallel` |
| **C4** | Requester heads section -> escalates to Dept Head | **COVERED** | `oms-backend/src/modules/requisition/request-flow/tests/approval-routing.integration.spec.ts`<br>`C4: section head requester escalates Line Manager to parent department head` |
| **C5** | Self / Duplicate approver deduplication | **COVERED** | `oms-backend/src/modules/requisition/request-flow/tests/approval-routing.integration.spec.ts`<br>`C5: skips self-approval or deduplicates same approver across steps` |
| **C6** | Nearest budget line owner lookup | **COVERED** | `oms-backend/src/modules/requisition/request-flow/tests/approval-routing.integration.spec.ts`<br>`C6: resolves budget owner from nearest unit hierarchy` |
| **C7** | Parallel stage: all approve or one rejects | **COVERED** | `oms-prod-dev/e2e/request-flow-page.spec.ts`<br>`C7: Parallel stage (People team and Procurement) remaining Reviewing until both approve` |
| **C8** | Full approval chain -> APPROVED, COMPLETED | **COVERED** | `oms-prod-dev/e2e/request-flow-page.spec.ts`<br>`C8: Final approval leading to Live banner, owner assignment, and tracking stepper` |
| **C9** | Budget owner rejection -> DECLINED | **COVERED** | `oms-prod-dev/e2e/request-flow-page.spec.ts`<br>`C9: Reject by budget owner leading to Rejected banner & comment` |
| **C10** | Send back, change need text, resume | **COVERED** | `oms-prod-dev/e2e/request-flow-page.spec.ts`<br>`C10: Send back banner, round number, Edit request button reopening wizard at Review` |
| **C11** | Send back, change count/duration, restart round | **COVERED** | `oms-backend/src/modules/requisition/request-flow/tests/approval-routing.integration.spec.ts`<br>`C11: structural changes on sent-back request restarts approval from step 1` |
| **C12** | Send back, route change X -> F | **COVERED** | `oms-backend/src/modules/requisition/request-flow/tests/approval-routing.integration.spec.ts`<br>`C12: route change on revision creates new process instance` |
| **C13** | Withdraw before approval vs after | **COVERED** | `oms-prod-dev/e2e/request-flow-page.spec.ts`<br>`C13: Withdraw before approval vs after approval` |
| **C14** | Expiry and auto-close | **COVERED** | `oms-backend/src/modules/requisition/request-flow/tests/approval-routing.integration.spec.ts`<br>`C14: past expiry date transitions line to AUTO_CLOSED and instance to EXPIRED` |
| **C15** | Approver decision panel facts & budget | **COVERED** | `oms-backend/src/modules/requisition/request-flow/tests/approval-routing.integration.spec.ts`<br>`C15: decision panel payload delivers complete route facts, advice comparison, and budget lines` |

---

### 12.6 Visibility (V) and UI Quality (U)

| ID | Scenario | Status | Test File & Name |
| :--- | :--- | :--- | :--- |
| **V1** | Unrelated user gets 404 | **COVERED** | `oms-backend/src/modules/requisition/request-flow/tests/request-flow-security.integration.spec.ts`<br>`V1: non-owner access to draft returns 404` |
| **V2** | Owner view post-approval & admin view-all | **COVERED** | `oms-backend/src/modules/requisition/request-flow/tests/request-flow-security.integration.spec.ts`<br>`V2: route owner and view-all administrators can access approved requests` |
| **V3** | Raw model input/output inaccessible to clients | **COVERED** | `oms-backend/src/modules/requisition/request-flow/tests/request-flow-audit.integration.spec.ts`<br>`V3: raw LLM input/output never exposed on standard request endpoints` |
| **U1** | Route facts match database exactly | **COVERED** | `oms-prod-dev/e2e/request-flow-wizard.spec.ts`<br>`U1: Route explorer facts equal the database and follow a rename` |
| **U2** | Analysing dialog (>= 2.5s, cancelable) | **COVERED** | `oms-prod-dev/e2e/request-flow-advice.spec.ts`<br>`Analysing dialog: displays spinner, timer, cancel button` |
| **U3** | Advice screen: rings, scores, comparisons | **COVERED** | `oms-prod-dev/e2e/request-flow-screens.spec.ts`<br>`R-2: Advice screen layout matches 1440px and 390px specifications` |
| **U4** | Approvers preview row | **COVERED** | `oms-prod-dev/e2e/request-flow-screens.spec.ts`<br>`R-3: Request page layout matches approved canvas specifications` |
| **U5** | 10s polling and stage grouping | **COVERED** | `oms-prod-dev/e2e/request-flow-page.spec.ts`<br>`U5 & C1: Routing screen statuses, stage grouping, captions, and 10s poll` |
| **U6** | Live banner with route owner & team | **COVERED** | `oms-prod-dev/e2e/request-flow-page.spec.ts`<br>`C8: Final approval leading to Live banner, owner assignment, and tracking stepper` |
| **U7** | Sent back banner & Review reopen | **COVERED** | `oms-prod-dev/e2e/request-flow-page.spec.ts`<br>`C10: Send back banner, round number, Edit request button reopening wizard at Review` |
| **U8** | My requests: chips, funding, count badge | **COVERED** | `oms-prod-dev/e2e/request-flow-my-requests.spec.ts`<br>`My requests: list, chips, filters, and badge count` |
| **U9** | Accessibility (44px, no hover-only, mobile) | **COVERED** | `oms-prod-dev/e2e/request-flow-screens.spec.ts`<br>`Quality audit: 44px minimum interactive targets and zero horizontal scroll` |

---

## 2. Spec Section 15.8: Revision 2 Acceptance Tests

| ID | Scenario | Status | Test File & Name |
| :--- | :--- | :--- | :--- |
| **B-1** | Grade options and balance lines filtered | **COVERED** | `oms-backend/src/modules/requisition/request-flow/tests/budget-draft.integration.spec.ts`<br>`B-1: returns active salary grades and parent hierarchy budget lines` |
| **B-2** | Exact grade cost requested calculation | **COVERED** | `oms-backend/src/modules/requisition/request-flow/tests/budget-draft.integration.spec.ts`<br>`B-2: calculates exact requested minor amount from chosen grade headcount and months` |
| **B-3** | Grade count mismatch, missing grades | **COVERED** | `oms-backend/src/modules/requisition/request-flow/tests/budget-draft.integration.spec.ts`<br>`B-3: enforces grade headcount matching requested resource count` |
| **B-4** | Budget line validation & Unbudgeted reason | **COVERED** | `oms-backend/src/modules/requisition/request-flow/tests/budget-draft.integration.spec.ts`<br>`B-4: enforces line total equality and unbudgeted reason requirement` |
| **B-5** | People count change clears budget step | **COVERED** | `oms-backend/src/modules/requisition/request-flow/tests/budget-draft.integration.spec.ts`<br>`B-5: changing headcount clears previously saved grade allocations` |
| **B-6** | Submit Budgeted reserves funds | **COVERED** | `oms-backend/src/modules/requisition/request-flow/budget/tests/budget-reservation.integration.spec.ts`<br>`B-6: submit creates reserve transactions and decrements available balance` |
| **B-7** | Concurrent budget exhaustion race (409) | **COVERED** | `oms-backend/src/modules/requisition/request-flow/budget/tests/budget-reservation.integration.spec.ts`<br>`B-7: concurrent submission exceeding available balance throws 409 BUDGET_NOT_AVAILABLE` |
| **B-8** | Reject/withdraw releases reservation | **COVERED** | `oms-backend/src/modules/requisition/request-flow/budget/tests/budget-lifecycle.integration.spec.ts`<br>`B-8: rejection or withdrawal writes RELEASE transactions and restores balance` |
| **B-9** | Send-back line modification re-reserves | **COVERED** | `oms-backend/src/modules/requisition/request-flow/budget/tests/budget-lifecycle.integration.spec.ts`<br>`B-9: resubmission with modified allocations releases prior reserve and applies new amount` |
| **B-10**| Engine failure inside submit rolls back | **COVERED** | `oms-backend/src/modules/requisition/request-flow/budget/tests/budget-reservation.integration.spec.ts`<br>`B-10: engine failure during submit leaves zero reserved funds` |
| **B-11**| Multi-line different owners stage completion | **COVERED** | `oms-backend/src/modules/requisition/request-flow/budget/tests/budget-lifecycle.integration.spec.ts`<br>`B-11: parallel budget owners all must approve before stage completes` |
| **B-12**| Unbudgeted: Finance step, no reservation | **COVERED** | `oms-backend/src/modules/requisition/request-flow/budget/tests/budget-lifecycle.integration.spec.ts`<br>`B-12: unbudgeted route routes to Finance without reserve transactions` |
| **B-13**| OPEX line with Route F mismatch warning | **COVERED** | `oms-backend/src/modules/requisition/request-flow/budget/tests/budget-reservation.integration.spec.ts`<br>`B-13: opex lines with route F generates mismatch warning and chip` |
| **B-14**| Budget choice changes after advice | **COVERED** | `oms-backend/src/modules/requisition/request-flow/budget/tests/budget-reservation.integration.spec.ts`<br>`B-14: changing budget allocations does not invalidate route advice` |
| **B-15**| Final approval transitions reserved -> locked | **COVERED** | `oms-backend/src/modules/requisition/request-flow/budget/tests/budget-lifecycle.integration.spec.ts`<br>`B-15: final approval transitions balance from reserved to locked (INITIATION)` |
| **B-16**| `budget_reserve_max_months` capping | **COVERED** | `oms-backend/src/modules/requisition/request-flow/budget/tests/budget-reservation.integration.spec.ts`<br>`B-16: duration exceeding max reservation months caps reserved amount` |
| **B-17**| Open period balance availability check | **COVERED** | `oms-backend/src/modules/requisition/request-flow/budget/tests/budget-reservation.integration.spec.ts`<br>`B-17: available funds checked strictly against open fiscal period` |
| **W-B** | Revision 2 Four-Step Flow & Brain Step | **COVERED** | `oms-prod-dev/e2e/request-flow-four-steps.spec.ts`<br>`Brain step: 8 questions on 1 screen, Continue enabled after 7 required answers, index ticks` |
| **F-1** | Floating suggestions panel | **COVERED** | `oms-prod-dev/e2e/request-flow-four-steps.spec.ts`<br>`Floating suggestions panel: Apply, Replace, Dismiss, bottom sheet at 390px` |
| **R-1** | Screen 1: Review screen layout & totals | **COVERED** | `oms-prod-dev/e2e/request-flow-screens.spec.ts`<br>`R-1: Review screen layout matches approved canvas at 1440px and 390px` |
| **R-2** | Screen 2: Advice screen layout & metrics | **COVERED** | `oms-prod-dev/e2e/request-flow-screens.spec.ts`<br>`R-2: Advice screen layout matches 1440px and 390px specifications` |
| **R-3** | Screen 3: Request page layout & stages | **COVERED** | `oms-prod-dev/e2e/request-flow-screens.spec.ts`<br>`R-3: Request page layout matches approved canvas specifications` |

---

## 3. Inherited Suites (`REQUISITION-E2E-DRAFT-TO-HR.md`)

| Suite | Scope | Status | Notes |
| :--- | :--- | :--- | :--- |
| **Drafts (`D1`–`D20`)** | Draft creation, validation, autosave, deletion | **PASS** | `oms-backend/test/e2e/drafts-d1-d20.e2e-spec.ts` |
| **Approvals (`A1`–`A14`)** | Multi-round approval chain, delegations, notifications | **PASS** | `oms-backend/test/e2e/approval-a1-a14.e2e-spec.ts` |
| **Submit (`S1`–`S14`)** | Legacy submission invariants & idempotency | **PASS** | `oms-backend/test/e2e/submit-s1-s14.e2e-spec.ts` |
| **Database Integrity** | Invariants I2, I3, I6 & 14 revision 2 integrity rules | **PASS** | `oms-backend/test/e2e/requisition-flow-integrity.e2e-spec.ts` |
