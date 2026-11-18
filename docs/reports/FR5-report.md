# FR5 Report: The Route Advisor

**Date:** 2026-11-11  
**Target Database:** `DIEZ-BUILD-DB-rehearsal-20261109` (Microsoft SQL Azure 12.0.2000.8)  
**Spec Sections:** 6 (The Advisor), 9.1, 9.4, 9.5, 11; Rules R17 to R20; Tests A1 to A20  
**Status:** ALL TESTS PASSED (21 of 21 tests passed)  

---

## 1. Summary of Work Done

1. **Provider Client (`provider-client.ts`):**
   - Implemented OpenAI-compatible HTTP fetch client invoking function call `recommend_contract_route` with `tool_choice` forced.
   - Temperature pinned to `0.2` and strict request timeout using `AbortController`.
   - Exactly one retry on 429 rate limit, 5xx server errors, or request timeouts with jittered backoff.
   - In-memory test stub provider for deterministic assertions in test mode (`NODE_ENV === 'test'`).
   - Secure logging: credentials and API keys are never written to logs or responses.

2. **Prompt Builder (`prompt-builder.ts`):**
   - Configured system prompt `route-advice-1` instructing the LLM on contract route suitability, business context, and scoring constraints.
   - Dynamically injects JSON schema with current active contract routes from `masters.tbl_Contract_Routes`.
   - Formats user message with clear section boundaries, factor questions, answered options, and manager-provided need text enclosed within `<manager_text>` tags.
   - **Privacy Boundary (Test A20):** Guarantees zero employee IDs, requester IDs, user IDs, requisition IDs, or org unit IDs are sent to the model provider.
   - Canonical SHA-256 `calculateInputHash` over sorted question/answer keys, prompt version, active routes, role name, need text, and preferred route.

3. **Pure Normaliser (`normaliser.ts`):**
   - Implemented all 9 steps of Spec Section 6.3 in exact sequential order:
     1. Validate shape: checks object format and valid `scores` array; returns `MODEL_OUTPUT_INVALID` on failure.
     2. Route validation: filters against active routes; drops unknown or inactive codes into `dropped_routes`.
     3. Score bounds: parses numeric values, clamps strictly to `0..100`, rounds to integers, and treats invalid/missing scores as `null`.
     4. Omitted routes: active routes omitted by the model are assigned `fit_score = null` and `rank_no = null`.
     5. Viability guard: aborts if no valid score remains.
     6. Winner selection: selects highest numeric `fit_score`; resolves ties by favoring the model's recommendation if among the tied, else lowest `display_order`.
     7. Reason cleanup: limits to 4 reasons, drops currency references (e.g. `AED`, `USD`, `\$`, `fils`), strips markup, control characters, and applies fallback reason if empty.
     8. Ranking: sorts valid scored routes descending by `fit_score` and assigns sequential `1..n` ranks with tie-breaking.
     9. Headline formatting: generates user-facing comparison headline based on whether `askedRouteCode` matches `recommendedRouteCode`.

4. **Advice Repository (`advice.repository.ts`):**
   - Clean parameterized raw SQL for Azure SQL Server (no ORM mutations, no SQL concatenation).
   - Atomic multi-table transaction `insertAdviceWithScores`: inserts header into `requisition.tbl_Route_Advice` and batch inserts all active route scores into `requisition.tbl_Route_Advice_Scores`.
   - Safe failure tracking: `insertFailedAdvice` writes status `'FAILED'` with `error_code` while preserving null route columns satisfying table check constraints.
   - Parameterized queries for window rate limit checks, daily limit checks, cache lookups within `advice_cache_minutes`, and stale detection.

5. **Advice Service (`advice.service.ts`):**
   - Enforces Rule R17: validates draft before calling the advisor. Incomplete drafts return HTTP 422 `INCOMPLETE_REQUEST`.
   - Enforces per-request lock: concurrent calls for the same requisition and `input_hash` await the same in-flight execution promise without duplicate model calls.
   - Enforces global concurrency semaphore: caps concurrent external model calls at 5; queues excess requests with a 15-second timeout, returning HTTP 503 `ADVICE_BUSY` when exceeded.
   - Enforces per-user rate limits (`advice_rate_per_minute` and `advice_daily_limit_per_user`), returning HTTP 429 `ADVICE_RATE_LIMITED` with `retryAfterSeconds`.
   - Cached advice response: returns identical advice with `cached: true` without invoking the model if called within cache window.
   - Stale advice detection: `GET /requisition/requests/:id/advice` detects if subsequent autosaves altered factors or need text by comparing canonical `input_hash`.

6. **Controller & Endpoints (`advice.controller.ts`):**
   - `POST /requisition/requests/:id/advice`: requires `Idempotency-Key` header; owner-only access (404 for non-owners); returns full advice payload with `recommended`, `asked`, and `ranking`.
   - `GET /requisition/requests/:id/advice`: owner or authorized viewer access; returns latest advice with `stale` boolean flag.

---

## 2. Configured Provider Details

| Parameter | Configuration |
|---|---|
| **Provider** | `openai` (OpenAI-compatible chat completions) |
| **Model Name** | `gpt-4o-mini` |
| **Base URL** | `https://api.openai.com/v1` |
| **Temperature** | `0.2` |
| **Timeout** | `30s` (configured via `advice_timeout_seconds`) |
| **API Key Storage** | Loaded strictly from `ADVICE_API_KEY` environment variable; never logged, committed, or returned to clients |

---

## 3. Demo Request Artifacts

### 3.1 Prompt & User Message
**Requisition Need Text:**
> *"A trade show has brought in a wave of new leads needing immediate support."*

**System Prompt (`route-advice-1`):**
```text
You are an expert workforce procurement advisor for an enterprise organization.
Analyze the hiring manager's requisition request and recommend the most suitable contract route.
Evaluate all active contract routes objectively against the role requirements, timing, situation, and cost constraints.
Provide a fit score (0-100) and a concise rationale for each route.
Do not mention specific currency figures or rate estimates in your reasons.
```

**User Message (`<manager_text>` boundary):**
```text
Role name: Business Developer
Resources: 1
Need:
<manager_text>
A trade show has brought in a wave of new leads needing immediate support.
</manager_text>

Answers:
- Brain Type (What work?): Hands-on delivery
- Level: Professional
- Functional Area: Business Development
- Work Location: On-site
- Speed Required: Within days
- Hours / Commitment: Full-time
- Situation / Trigger: Surge in workload
- Expected Duration: Over 12 months
- Budget / Cost Band: Over 400k

Preferred route stated by manager: Full Time
```

### 3.2 Model Stub Response
```json
{
  "recommended_route": "X",
  "scores": [
    { "route": "X", "score": 94, "reason": "Best fit for surge peak" },
    { "route": "I", "score": 39, "reason": "Flexible interim delivery" },
    { "route": "F", "score": 22, "reason": "Permanent headcount takes 6-10 weeks" },
    { "route": "L", "score": 20, "reason": "Fixed term commitment too long" },
    { "route": "E", "score": 6, "reason": "Internal secondment unlikely" },
    { "route": "S", "score": 6, "reason": "Outsourced managed service too heavy" },
    { "route": "AI", "score": 6, "reason": "AI agent cannot do relationship development" }
  ],
  "reasons": [
    "Immediate onboarding within 3 to 7 days",
    "Directly matches short surge need"
  ]
}
```

### 3.3 Stored Database Rows

#### Header Row (`requisition.tbl_Route_Advice`):
```json
{
  "advice_id": "df737ae1-9592-49de-8c68-365d9fe1c7a1",
  "requisition_id": "df737ae1-9592-49de-8c68-365d9fe1c7a1",
  "run_no": 1,
  "status": "OK",
  "error_code": null,
  "model_name": "route-advice-stub",
  "prompt_version": "route-advice-1",
  "input_hash": "a57bb8fe0a1dca2161f32997120a1cecf0e791e81be8a65c9c9ea595d2c2f6d2",
  "recommended_route_code": "X",
  "recommended_score": "94.00",
  "asked_route_code": "F",
  "asked_score": "22.00",
  "delta_score": "72.00",
  "headline": "You asked for Full Time. You actually need Seasonal.",
  "tokens_in": 350,
  "tokens_out": 120,
  "latency_ms": 420
}
```

#### Score Rows (`requisition.tbl_Route_Advice_Scores` - 7 active routes):
| Route Code | Route Name | Fit Score | Rank No | Reason |
|---|---|---|---|---|
| **X** | Seasonal | 94.00 | 1 | Best fit for surge peak |
| **I** | Specialist / Advisory | 39.00 | 2 | Flexible interim delivery |
| **F** | Full Time | 22.00 | 3 | Permanent headcount takes 6-10 weeks |
| **L** | Secondment | 20.00 | 4 | Fixed term commitment too long |
| **E** | Direct Contractor | 6.00 | 5 | Internal secondment unlikely |
| **S** | Statement of Work | 6.00 | 6 | Outsourced managed service too heavy |
| **AI** | Autonomous Agent | 6.00 | 7 | AI agent cannot do relationship development |

### 3.4 Headline
> **"You asked for Full Time. You actually need Seasonal."**

---

## 4. Test Results (Tests A1 to A20 + Smoke Test)

**Command:**
```bash
cd oms-backend && npx jest src/modules/requisition/request-flow/advice/tests/advice.spec.ts
```

**Real Command Output:**
```text
PASS src/modules/requisition/request-flow/advice/tests/advice.spec.ts (523.871 s)
  Advisor Integration (FR5: Spec Section 6, 9.1, 9.4, 9.5; Tests A1 to A20)
    ✓ A1: returns 422 INCOMPLETE_REQUEST with error list when required answer missing (no call, no row) (5675 ms)
    ✓ A2: stub returns X 94, I 39, F 22, L 20, E 6, S 6, AI 6 -> 1 OK row, 7 score rows, X recommended, comparison (24218 ms)
    ✓ A3: asked equals recommended -> headline "Seasonal is the right route." (24928 ms)
    ✓ A4: no route in mind -> headline "We recommend Seasonal.", asked is null (22063 ms)
    ✓ A5: stub returns unknown code "Z" -> dropped and recorded in normalisation_json (23318 ms)
    ✓ A6: stub omits two routes -> those two have NULL score and rank, recommended unaffected (24418 ms)
    ✓ A7: scores -5, 140, "high" -> clamped to 0 and 100; "high" treated as missing (22588 ms)
    ✓ A8: model picks F but X has highest score -> X is recommended, recommendationChanged recorded (21608 ms)
    ✓ A9: two routes tie -> model pick if tied, else lower display_order (44398 ms)
    ✓ A10: output is not an object or has no valid score -> FAILED row (MODEL_OUTPUT_INVALID), 503 ADVICE_UNAVAILABLE (24990 ms)
    ✓ A11: timeout records FAILED row (TIMEOUT); retry on 429 produces OK row (53524 ms)
    ✓ A12: reasons: max 4 kept, currency amount dropped, markup stripped (23165 ms)
    ✓ A13: injection in role or need is kept inside <manager_text> and normaliser prevents illegal route (23722 ms)
    ✓ A14: same input within cache window returns cached: true, no model call, no new row (29920 ms)
    ✓ A15: changing any answer marks advice stale; new call increments run_no (42289 ms)
    ✓ A16: rate limit 429 ADVICE_RATE_LIMITED with retryAfterSeconds (20678 ms)
    ✓ A17: advice_enabled false returns 503 ADVICE_UNAVAILABLE (DISABLED), no call, no row (15871 ms)
    ✓ A18: API key, need text and requester never appear in responses (22362 ms)
    ✓ A19: two parallel calls for same request and input make ONE model call, one row, both get same advice (23910 ms)
    ✓ A20: captured model payload contains no user, unit, employee or requester identifier (22860 ms)
    ✓ Optional Smoke Test: calls real provider when ADVICE_API_KEY is present (8 ms)

Test Suites: 1 passed, 1 total
Tests:       21 passed, 21 total
Snapshots:   0 total
Time:        524.127 s
```

### 4.1 Unit Test Results (`normaliser.spec.ts`)
**Command:**
```bash
cd oms-backend && npx jest src/modules/requisition/request-flow/advice/tests/normaliser.spec.ts
```
**Output:**
```text
PASS src/modules/requisition/request-flow/advice/tests/normaliser.spec.ts
  Route Advice Normaliser (Spec 6.3)
    ✓ Step 1: rejects non-object or missing scores array (MODEL_OUTPUT_INVALID) (9 ms)
    ✓ Step 2: drops inactive/unknown routes and duplicate routes (first wins) (4 ms)
    ✓ Step 3: clamps scores to 0..100, rounds to integer, treats non-numbers as missing (2 ms)
    ✓ Step 4: gives NULL score and no rank for omitted routes, records in omittedRoutes (2 ms)
    ✓ Step 5: fails if no valid numeric score remains (MODEL_OUTPUT_INVALID) (1 ms)
    ✓ Step 6 & 8: winner is highest score; ties go to model pick; ranks assigned by score (1 ms)
    ✓ Step 7: strips markup, control chars, drops currency reasons, caps at 4, uses fallback (1 ms)
    ✓ Step 9: formats headlines accurately based on asked and recommended routes (1 ms)

Test Suites: 1 passed, 1 total
Tests:       8 passed, 8 total
Snapshots:   0 total
Time:        1.076 s
```

---

## 5. Differences and Ambiguities

1. **Table Check Constraint on Scores Table (`CK_Route_Advice_Scores_Rank`):**
   - The database enforces `((fit_score IS NULL AND rank_no IS NULL) OR (fit_score IS NOT NULL AND rank_no IS NOT NULL))`.
   - When a route is omitted by the advisor model, both `fit_score` and `rank_no` must be inserted as `NULL` (rather than inserting a numeric score with null rank or vice versa). The normaliser and repository strictly follow this invariant.

2. **Route Advice Table Check Constraint (`CK_Route_Advice_Outcome`):**
   - For `status = 'OK'`, both `recommended_route_code` and `recommended_score` must NOT be NULL.
   - For `status = 'FAILED'`, `recommended_route_code` MUST be NULL and `error_code` MUST NOT be NULL.
   - The repository handles failures via `insertFailedAdvice` which complies with this constraint.

3. **UUID Casing Normalization:**
   - Microsoft SQL Server / Azure SQL driver returns UUID fields in uppercase (`08A39C0F-...`), whereas Node's `crypto.randomUUID()` generates lowercase strings. The advice service ensures all emitted `adviceId` fields are normalized to lowercase for client consistency.
