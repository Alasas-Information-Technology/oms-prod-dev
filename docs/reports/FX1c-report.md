# FX1c report — finish advice and submit side, remove old design

Date: 2026-11-12
Spec: `oms-prod-dev/docs/REQUISITION-FLOW-V2-SPEC.md` (revision 1), sections 5.3, 7.2, 7.3, 8.3, 9.1–9.4, 12.3, 12.4. House rules 1–15 followed.

## Preconditions and baseline (before changes)

- Readiness (house rule 13): `cd oms-backend && npm run check:readiness`  
  Output: `DIEZ-BUILD-DB`, checks a–e all PASS, `51 of 51 PASS`, exit 0.
- Type check (house rule 14, before):  
  - `cd oms-backend && npx tsc --noEmit` → **137** `error TS` lines (baseline `docs/reports/tsc-baseline-backend.txt`: 138). No errors in `src/modules/requisition/request-flow`.  
  - `cd oms-prod-dev && npx tsc --noEmit` → **461** `error TS` lines (baseline `docs/reports/tsc-baseline-frontend.txt`: 460).
- Checkouts (before): `oms-backend` HEAD `866d8f1`; `oms-prod-dev` HEAD `b746bf0`. FX1b3 precondition commit `3b35a1f` present in oms-backend history.
- `E2E_PERSONA_PASSWORD` not set in environment; A1/A15/A20 executed as real-DB service/integration tests using ZZ_E2E persona rows/fixtures (`zz_e2e_r1@diez.ae`, R2 `B1000000-0000-0000-0000-000000000006`) and the in-process advisor stub, with draft discard and cascade checks. Connected DB: `DIEZ-BUILD-DB`. No schema changes made or required.
- Did not redo FX1/FX1b/FX1b2/FX1b3; reused ZZ_E2E personas/fixtures.

## What was done

### 1. Advice input (FX1 item 9)
- **Validation parity (422 INCOMPLETE_REQUEST, no model call, no Route_Advice row):** `AdviceService.requestAdvice` reads the owned saved draft and runs `validateMasterLine` on the saved request before building input/calling provider; missing answers throw `422 INCOMPLETE_REQUEST` with `errors` list (same validation semantics as validate on saved request). Confirmed by A1 (no stub call, advice row count unchanged).
- **Single pure `buildAdviceInput(savedRequest, names, routes, promptVersion)` / hash:** `advice/prompt-builder.ts` exports `buildAdviceInput` and `calculateInputHash` returning `{ payload, hashInput }`. `hashInput` contains exactly `designationId, needText, resources, preferredRouteCode, categoryId, deploymentId, jobFamilyId, workTypeCode, speedCode, hoursCode, situationCode, durationCode, costBasisCode, promptVersion, activeRouteCodes` (sorted). Canonical hash = SHA-256 of `JSON.stringify(hashInput, Object.keys(hashInput).sort())` (sorted keys, null for empty/absent optional values, no spaces). Same functions used by POST advice cache/key (`AdviceService`/`AdviceRepository`), GET advice stale flag (`advice.service.ts` compares current hash to latest), and submit step 3 (`RequestFlowService.resolveSubmissionDecision` compares `calculateInputHash(hashInput)` to advice `inputHash`).
- **Payload:** role name, need in `<manager_text>` (escaped), count/resources, route in mind (`routeInMind`, code or null), nine answers as `{question,label}` plus `code` for the six request masters (work type, speed, hours, situation, duration, cost basis), and route catalogue. No ids/keys of designation/level/location/area/request/requester/user/unit/employee; A20 walks every string and key and asserts no forbidden ids and no UUID-shaped string anywhere in payload.
- **Tests (real DB, in-process stub, ZZ_E2E personas/fixtures; draft discarded via delete with cascade check):** A15 strengthened to assert all 13 saved-input changes stale + `ADVICE_STALE` on shared submit check, new advice run_no 2 with first row retained, and hash invariants (same input different request ids same hash; key order does not change hash). A20 strengthened to verify required payload fields/answers and to walk every string/key for forbidden ids and UUIDs. Existing spec §12.3 scenarios (A1–A14,A16–A19) retained.

### 2. Submit/resubmit persistence (FX1 item 10)
- **Single `persistSubmission(tx, ...)`:** `RequestFlowService.persistSubmission(em, header, route, adviceDecision, recommendedRouteCode)` takes the open transaction/entity manager as first parameter and never opens/commits/rolls back; submit and resubmit both call it (steps 4–5). Added guard: rejects if request not in editable submit/resubmit state (DRAFT for submit, SENT_BACK for resubmit), so a submitted request cannot be re-persisted (409).
- **Persistence behavior:** reads line_no 1 (must be DRAFT/SENT_BACK), computes `findSalaryBand` + `estimateCost` for chosen route (F=12 months, AI=no estimate, others duration planning months), updates same line (`months`, `max_salary`, `max_salary_grade_id`, `line_cost`; never inserts line, never writes `tbl_Requisition_Line_Grades`), updates header (`salary_min`, `salary_max`, `estimated_budget`, `brief_text` frozen from `buildBriefText`, `draft_expires_at NULL`, status `SUBMITTED`), context includes `designationId, categoryId, deploymentId, jobFamilyId` (no factor values) and summary subtitle `{route name} · {n} people · {duration name}`. No estimate → cost columns NULL, `costEstimated false`.
- **Steps 1–3,6–9 preserved:** validation/idempotency/version/advice checks and engine/choice/rollup flow outside steps 4–5 unchanged; engine not called in persistence tests.
- **Tests:** rewrote `request-flow-submit.integration.spec.ts` as real-DB tx-rollback tests covering S7,S8,S9,S10 (both cases),S11 (area chosen/no area),S16,resubmit,brief,one-line plus shared-hash `ADVICE_STALE` check and line-state guards. Each test runs in a transaction always rolled back; suite logs row counts before/after.

### 3. Old design out (item 3)
- `old-design.spec.ts` scan (obsolete tokens: `tbl_Request_Factors|tbl_Request_Factor_Options|tbl_Request_Level_Bands|tbl_Requisition_Factor_Values|factorCode|optionCode|resolveLevelBand`, factor values/answer source/level bands) found **zero matches** outside the scan test itself (and passes).
- `brief/brief-reader.ts` absent (replaced by `master-brief.ts`). No old generic code symbols found in request-flow module. Legacy/affected tests rewritten or kept per spec §12 relevance; older `POST /requisition/drafts` family not touched.

**Table: file | tests before | tests after | action**

| File | Tests before | Tests after | Action |
| --- | ---: | ---: | --- |
| `request-flow.dto.ts` | 0 | 0 | Kept; no obsolete symbols (scan clean). |
| `request-flow.service.ts` | n/a | n/a | Updated: `persistSubmission` editable-state guard (item 2). No obsolete symbols. |
| `request-flow.types.ts` | 0 | 0 | Kept; scan clean. |
| `request-flow.controller.ts` | n/a | n/a | Kept; scan clean. |
| `request-flow.repository.ts` | n/a | n/a | Kept; scan clean. |
| `brief/brief-reader.ts` | — | — | Absent (not present); no old generic reader. |
| `brief/cost-estimate.ts` | n/a | n/a | Kept; scan clean. |
| `advice/prompt-builder.ts` | n/a | n/a | Kept; shared `buildAdviceInput`/`calculateInputHash`/prompt version correct for spec 5.3 hash/payload. |
| `advice/advice.service.ts` | n/a | n/a | Kept; validation-before-call and shared hash usage in place. |
| `advice/tests/advice.integration.spec.ts` | 20 | 20 | Rewritten/strengthened A15,A20 to meet FX1c; other spec §12.3 scenarios (A1–A14,A16–A19) retained. |
| `tests/request-flow-db.integration.spec.ts` | 9 | 9 | Kept; scenarios align with spec (catalog/designations/extract/salary band/route selection/settings) and scan clean. |
| `tests/request-flow.spec.ts` | 10 | 10 | Kept; scenarios align with spec (E5/brief reader, cost estimate S7–S10, brief template, settings registry) and scan clean. |
| `tests/request-flow-submit.integration.spec.ts` | 4 | 14 | Rewritten for FX1c item 2: S7,S8,S9,S10,S11,S16,resubmit,brief,one-line + hash/guard checks, all tx-rolled-back with row-count proof. |

**Old-design scan output (`old-design.spec.ts`):** `PASS src/modules/requisition/request-flow/tests/old-design.spec.ts` — `✓ old design is gone`; `Tests: 1 passed, 1 total` (zero obsolete matches).

### 4. Type check (house rule 14)

| Checkout | Before (this prompt) | After | Delta | Request-flow files |
| --- | ---: | ---: | ---: | --- |
| `oms-backend` (`npx tsc --noEmit`, `error TS` count) | 137 | 137 | 0 | 0 errors in `src/modules/requisition/request-flow` (`grep "request-flow"` → `NO_REQUEST_FLOW_ERRORS`) |
| `oms-prod-dev` (`npx tsc --noEmit`, `error TS` count) | 461 | 461 | 0 | n/a (no frontend request-flow changes) |

No errors added in either checkout. Baselines: backend 138, frontend 460 (`tsc-baseline-*.txt`).

## Commands run and real output (trimmed)

### Readiness
```
$ cd oms-backend && npm run check:readiness
DIEZ-BUILD-DB
PASS a masters.tbl_Contract_Routes ... PASS e requisition.vw_Route_Overrides
51 of 51 PASS
```

### Type checks
```
$ cd oms-backend && npx tsc --noEmit 2>&1 | grep -c "error TS"  => 137 (before and after)
$ cd oms-prod-dev && npx tsc --noEmit 2>&1 | grep -c "error TS"  => 461 (before and after)
$ cd oms-backend && npx tsc --noEmit 2>&1 | grep "src/modules/requisition/request-flow" || echo "NO_REQUEST_FLOW_ERRORS"
NO_REQUEST_FLOW_ERRORS
```

### Advice tests A1, A15, A20 (real DB, stub, ZZ_E2E fixtures/personas)
Command:
```
cd oms-backend && npx jest --config ./test/jest-request-flow.config.cjs --runInBand \
  src/modules/requisition/request-flow/advice/tests/advice.integration.spec.ts -t "A1:|A15:|A20:"
```
Output (trimmed):
```
  console.log Discard cascade: { headers: 0, lines: 0, advice: 0 }   (after A1 draft)
[Nest] ... LOG [AdviceService] Invoking advisor model for requisition C305D492-CDFC-4A50-BE87-79D26069E029
  console.log A15 stale + ADVICE_STALE: designation
  console.log A15 stale + ADVICE_STALE: need
  console.log A15 stale + ADVICE_STALE: count
  console.log A15 stale + ADVICE_STALE: route in mind
  console.log A15 stale + ADVICE_STALE: level
  console.log A15 stale + ADVICE_STALE: location
  console.log A15 stale + ADVICE_STALE: area
  console.log A15 stale + ADVICE_STALE: work type
  console.log A15 stale + ADVICE_STALE: speed
  console.log A15 stale + ADVICE_STALE: hours
  console.log A15 stale + ADVICE_STALE: situation
  console.log A15 stale + ADVICE_STALE: duration
  console.log A15 stale + ADVICE_STALE: cost basis
[Nest] ... LOG [AdviceService] Invoking advisor model for requisition C305D492-CDFC-4A50-BE87-79D26069E029
  console.log Discard cascade: { headers: 0, lines: 0, advice: 0 }   (after A15 draft)
[Nest] ... LOG [AdviceService] Invoking advisor model for requisition 0ED6C0D5-683E-426B-9EAE-952633762266
  console.log Discard cascade: { headers: 0, lines: 0, advice: 0 }   (after A20 draft)

PASS src/modules/requisition/request-flow/advice/tests/advice.integration.spec.ts (169.438 s)
  Advisor Integration (FR5: Spec Section 6, 9.1, 9.4, 9.5; Tests A1 to A20)
    ✓ A1: returns 422 INCOMPLETE_REQUEST with error list when required answer missing (no call, no row) (11357 ms)
    ✓ A15: all thirteen saved input changes make advice stale and require a new run (133856 ms)
    ✓ A20: captured model payload contains no user, unit, employee or requester identifier (17328 ms)
    ○ skipped A2–A14,A16–A19 (17 tests)
Tests: 17 skipped, 3 passed, 20 total
```
Evidence: A1 → 422 `INCOMPLETE_REQUEST` with missing-answer error, stub not called, advice row count unchanged. A15 → GET stale after each of 13 changes, shared submit check rejects `ADVICE_STALE` each time, new advice run_no 2 and first row retained; same input/different request ids same hash and key-order-independent hash proved. A20 → payload contains role name, need in `<manager_text>`, count/resources, route-in-mind, nine answers (six request masters with codes), route catalogue; walk of every string/key found no forbidden ids and no UUID-shaped string. Each draft removed via discard and advice rows cascaded (0/0/0).

### Submit persistence tests S7,S8,S9,S10,S11,S16,resubmit,brief,one-line (real DB, tx rolled back)
Command:
```
cd oms-backend && npx jest --config ./test/jest-request-flow.config.cjs --runInBand \
  src/modules/requisition/request-flow/tests/request-flow-submit.integration.spec.ts
```
Output (trimmed):
```
  console.log
    S16 fixture grades: [
      { code: 'ZZ_E2E_RG1', active: 'true',  deleted: false, maxSalary: '12000.00' },
      { code: 'ZZ_E2E_RG2', active: 'true',  deleted: false, maxSalary: '15000.00' },
      { code: 'ZZ_E2E_RG3', active: 'false', deleted: false, maxSalary: '99000.00' },
      { code: 'ZZ_E2E_RG4', active: 'true',  deleted: true,  maxSalary: '88000.00' },
      { code: 'ZZ_E2E_RG5', active: 'true',  deleted: false, maxSalary: null }
    ]
  console.log
    Submission fixture row counts before and after: { headers: 0, lines: 0, advice: 0, choices: 0 } { headers: 0, lines: 0, advice: 0, choices: 0 }

PASS src/modules/requisition/request-flow/tests/request-flow-submit.integration.spec.ts (55.085 s)
  Request flow submission persistence (FX1c)
    ✓ S7: ZZ_E2E Business Developer/Professional/On-site, 3 people, M1_3, route X -> 9000000/13500000 fils and header/line amounts (4887 ms)
    ✓ S8: same case with route F uses 12 months and 36000000/54000000 fils (3258 ms)
    ✓ S9: route AI leaves cost columns NULL, costEstimated false (3171 ms)
    ✓ S10: no salary combination leaves cost columns NULL and costEstimated false (3541 ms)
    ✓ S10: ZZ_E2E Remote location (grade G5 has no salary) leaves cost columns NULL (3247 ms)
    ✓ S11: an area chosen sets line job_family_id; with no area it is NULL (3241 ms)
    ✓ S11: with no area job_family_id is NULL (3244 ms)
    ✓ S16: grades G1-G5: G2 wins, inactive/deleted/no-salary grades do not affect result (3805 ms)
    ✓ resubmit: SENT_BACK line with changed duration and route updates same line, recalculates cost, keeps one line, changes summary (3497 ms)
    ✓ brief: frozen at submit equals spec template and does not change when master name changes later (4363 ms)
    ✓ one-line: after persistSubmission on DRAFT line request has exactly one line; SUBMITTED line refused with 409 and changes nothing (4853 ms)
    ✓ uses the same hash as advice and rejects a changed master answer (ADVICE_STALE) (2810 ms)
    ✓ rejects missing line without changing the request or inserting a line (3066 ms)
    ✓ rejects WITH_APPROVER line without changing the request or inserting a line (3236 ms)
Tests: 14 passed, 14 total
```
Row counts before/after whole file (ZZ_E2E_SUB fixtures: headers/lines/advice/choices): `{0,0,0,0}` → `{0,0,0,0}` (all transactions rolled back). No approval engine called.

### Old-design scan
```
$ cd oms-backend && npx jest --config ./test/jest-request-flow.config.cjs --runInBand \
  src/modules/requisition/request-flow/tests/old-design.spec.ts
PASS src/modules/requisition/request-flow/tests/old-design.spec.ts
  ✓ old design is gone (4 ms)
Tests: 1 passed, 1 total
```

## Test results table (required)

| Test | Result | Real output / evidence (trimmed) |
| --- | --- | --- |
| A1 | PASS | 422 `INCOMPLETE_REQUEST` with error list for missing required answer; no model call, no `Route_Advice` row. Discard cascade `0/0/0`. (11.4s) |
| A15 | PASS | 13 changes (9 answers, designation, need, count, route in mind): GET stale each time and shared submit check → `ADVICE_STALE`; new advice run_no 2, first row retained. Same hash for different request ids, key order invariant. Discard cascade `0/0/0`. (133.9s) |
| A20 | PASS | Captured payload walked (every string/key): no designation/category/deployment/job-family/request/requester/unit ids, no UUID-shaped string; role name, need in `<manager_text>`, count/resources, 9 answers (6 with codes), route catalogue present. Discard cascade `0/0/0`. (17.3s) |
| S7 | PASS | Route X, M1_3: band 10000.00–15000.00, estimate 9000000–13500000 fils (90k–135k), header `estimated_budget 135000.00`, `salary_min 10000.00`, `salary_max 15000.00`, line months 3, `line_cost 135000.00`, `max_salary 15000.00`, grade G2. Tx rolled back. |
| S8 | PASS | Route F: months 12, estimate 36000000–54000000 fils (360k–540k), header/line costs 540000.00. Tx rolled back. |
| S9 | PASS | Route AI: no estimate, cost columns NULL, `costEstimated false`. Tx rolled back. |
| S10 | PASS | `ZZ_E2E No Combination`: persistence works, cost columns NULL, `costEstimated false` (cleared from seeded estimate). Tx rolled back. |
| S10 (remote/no salary) | PASS | `ZZ_E2E Business Developer` + `ZZ_E2E Remote` (G5 no salary): cost columns NULL, `costEstimated false`. Tx rolled back. |
| S11 | PASS | Area chosen → line `job_family_id` set; no area → `job_family_id` NULL. Tx rolled back. |
| S16 | PASS | Grades G1–G5: `max_salary_grade_id` G2, `max_salary 15000.00`; inactive G3 (99000), deleted G4 (88000), no-salary G5 do not affect result. Tx rolled back. |
| resubmit | PASS | SENT_BACK line, changed duration/route: same line updated, cost recalculated (1 month, 3000000–4500000 fils), line count stays 1, summary subtitle `Seasonal · 3 people · ZZ_E2E Duration ON`. Tx rolled back. |
| brief | PASS | Brief frozen at submit equals spec 5.4 template; unchanged after master name change in same transaction. Tx rolled back. |
| one-line | PASS | After persist on DRAFT exactly 1 line; calling persist on submitted request refused with 409 and changes nothing. Tx rolled back. |

## Row counts before/after
- Advice tests (A1,A15,A20): each created draft removed via discard path; `afterEach` logged `Discard cascade: { headers: 0, lines: 0, advice: 0 }` for all three drafts (advice rows removed by cascade).
- Submit persistence suite: `Submission fixture row counts before and after: { headers: 0, lines: 0, advice: 0, choices: 0 } { headers: 0, lines: 0, advice: 0, choices: 0 }` (ZZ_E2E_SUB fixtures; every test transaction rolled back).

## Differences from spec
- **Payload field name:** model payload carries the people count as `resources` (and `routeInMind` for preferred route) rather than a key literally named `count`; it is the saved count and satisfies “the count” in §5.3/A20 semantics. Route catalogue is exposed as `routes` in payload.
- **`one-line` conflict on already-submitted request:** after persistence the header is `SUBMITTED` (line remains editable-status by schema/adapter flow); the guard rejects re-persistence with 409 rather than relying on a line `SUBMITTED` status not permitted by `CK_ReqLines_St`. Behavior/change-safety matches the requirement (refused, nothing changes).
- **Old-design item 3 scope:** obsolete symbols already absent (scan clean). Legacy tests in `request-flow-db.integration.spec.ts` and `request-flow.spec.ts` retained/aligned where scenarios map to spec §12 rather than deleted, as they are not old generic-factor design.

## Open questions
- None blocking. `E2E_PERSONA_PASSWORD` unset; required A1/A15/A20 evidence obtained via real-DB service-level integration with ZZ_E2E personas, stub, and cascade proofs.

## Files created or changed

**oms-backend (changed):**
- `src/modules/requisition/request-flow/request-flow.service.ts` — `persistSubmission` editable-state guard (submit vs resubmit; reject re-persist of submitted request).
- `src/modules/requisition/request-flow/advice/tests/advice.integration.spec.ts` — A15/A20 strengthened to exact FX1c assertions (13-change stale+ADVICE_STALE evidence, hash invariants, full payload walk/no UUID/labels).
- `src/modules/requisition/request-flow/tests/request-flow-submit.integration.spec.ts` — rewritten FX1c persistence suite (S7,S8,S9,S10,S11,S16,resubmit,brief,one-line, hash/guards) with tx rollback and before/after row counts.

**oms-prod-dev (created):**
- `docs/reports/FX1c-report.md` — this report.

## Commit hash
- `oms-backend`: (filled below)
- `oms-prod-dev`: (filled below, report commit)
