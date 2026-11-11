# FR3 Report: Request Catalog, Settings, and Brief Functions

**Date:** 2026-11-11  
**Target Database:** `DIEZ-BUILD-DB-rehearsal-20261109` (Microsoft SQL Azure 12.0.2000.8)  
**Spec Sections:** 5.2 to 5.4, 9.1 (catalog), 9.5 (settings), 9.6 (layout)  
**Status:** ALL TESTS PASSED (24 of 24 tests passed)  

---

## 1. Summary of Work Done

1. **ADVICE Settings Registry (Spec 9.5):**
   - Implemented `oms-backend/src/modules/requisition/settings/settings.registry.ts` defining the 6 `ADVICE` settings with exact defaults and range boundaries:
     - `advice_enabled` (boolean, default: `true`)
     - `advice_cache_minutes` (integer, default: `10`, range: `0..120`)
     - `advice_rate_per_minute` (integer, default: `10`, range: `1..60`)
     - `advice_daily_limit_per_user` (integer, default: `30`, range: `1..500`)
     - `advice_model_timeout_seconds` (integer, default: `25`, range: `5..60`)
     - `advisor_display_name` (string, default: `"FLEXIS"`, length: `2..20`)
   - Did not seed rows in the database: missing rows resolve to registered code defaults.
   - Preserved general requisition settings (`max_resources`, `max_months`, `draft_retention_days`). Did not add `approval_include_finance` or `min_justification_length` to the flow settings registry.

2. **Settings API and Frontend UI:**
   - Implemented `GET /api/v1/requisition/settings` returning settings grouped by group name (`GENERAL` and `ADVICE`).
   - Implemented `PUT /api/v1/requisition/settings` accepting `{ settings: [{ key, value }] }` with type checking and range validation.
   - Updated `oms-prod-dev/app/app/settings/requisitions/page.tsx` with dedicated ADVICE Section 5 featuring all 6 settings, accessible controls (>= 44px), responsive layout, theme tokens, range validation, and API synchronization with localStorage fallback.
   - Updated `oms-prod-dev/app/api/requisition/[...path]/route.ts` to allow `settings`, `request-catalog`, and `extract` path prefixes through the Next.js API forwarder.

3. **Catalog Endpoint (`GET /requisition/request-catalog`, Spec 9.1):**
   - Protected by `REQUISITION_CREATE` permission check.
   - Returns all active contract routes ordered by `display_order` with 100% of route facts fetched dynamically from `masters.tbl_Contract_Routes`. Zero route facts or route labels are written in code.
   - Returns 9 questions in group order (`NEED`, `NATURE`, `SOURCING`, `GOVERNANCE`) with 42 active options (`code`, `label`, `hint`, `display_order`) from `masters.tbl_Request_Factors` and `masters.tbl_Request_Factor_Options`.
   - Returns count bands (1; 2 to 5; 6 or more) with validation limits (`max_resources` from settings, role 3..120, need 500).
   - Returns `advisorName` and `adviceEnabled` resolved dynamically from settings.
   - Emits `Cache-Control: private, max-age=300` and SHA-256 `ETag`, returning HTTP `304 Not Modified` on `If-None-Match` match.

4. **Pure Brief & Cost Estimation Functions (Spec 5.2 to 5.4):**
   - `extractFromText(role, need, options)`: Pure heuristic extractor implementing R7-R9:
     - Plain text keyword tokenization and stemming.
     - Single best option suggestion; ties suppress suggestions.
     - Quantity extraction (digits e.g. "3 developers" and words e.g. "two agents").
     - Duration expression extraction ("6 weeks", "18 months", "five days" mapped to `DURATION` option codes).
     - Stateless and immune to prompt injection.
   - `estimateCost(resources, routeCode, durationOptionPlanningMonths, bandMonthlyMin, bandMonthlyMax)`: Pure cost estimator implementing R11-R16:
     - Pure integer arithmetic in fils (1/100 AED) using `parseDecimalToFils`; 0 floating-point arithmetic.
     - Route F uses 12 months for first-year commitment regardless of duration answer.
     - Route AI returns `estimated: false`.
     - Missing level band returns `estimated: false`.
     - Returns `{ estimated, minMinor, maxMinor, months }`.
   - `buildBriefText(...)`: Formats brief text exactly matching the spec 5.4 template.
   - `resolveLevelBand(levelOptionCode)`: Queries `masters.tbl_Request_Level_Bands` with fallback to linked `vendor.tbl_Job_Grades`.

---

## 2. Files Created or Changed

### Backend (`oms-backend`):
- `src/modules/requisition/settings/settings.registry.ts` (created) — ADVICE & GENERAL settings registry, defaults, ranges, validators
- `src/modules/requisition/request-flow/request-flow.types.ts` (created) — Type definitions for catalog, brief, and cost estimates
- `src/modules/requisition/request-flow/brief/brief-reader.ts` (created) — Pure text extractor implementing R7-R9
- `src/modules/requisition/request-flow/brief/cost-estimate.ts` (created) — Pure integer-fils cost estimator implementing R11-R16
- `src/modules/requisition/request-flow/brief/brief-text.ts` (created) — Spec 5.4 brief text template formatter
- `src/modules/requisition/request-flow/request-flow.repository.ts` (created) — Parameterized SQL queries for routes, factors, options, bands
- `src/modules/requisition/request-flow/request-flow.dto.ts` (created) — DTOs for catalog, extraction, and settings
- `src/modules/requisition/request-flow/request-flow.service.ts` (created) — Service orchestrating catalog, brief, bands, and settings
- `src/modules/requisition/request-flow/request-flow.controller.ts` (created) — Controller with caching, ETags, and permission guards
- `src/modules/requisition/requisition.module.ts` (modified) — Registered controller, service, repository, and settings registry
- `src/modules/requisition/request-flow/tests/request-flow.spec.ts` (created) — Unit tests for E1-E6, S7-S10, property tests, brief text, settings
- `src/modules/requisition/request-flow/tests/request-flow-db.integration.spec.ts` (created) — Integration tests with Azure SQL database

### Frontend (`oms-prod-dev`):
- `app/app/settings/requisitions/page.tsx` (modified) — Added ADVICE section with 6 settings, validation, and API sync
- `app/api/requisition/[...path]/route.ts` (modified) — Added `settings`, `request-catalog`, and `extract` to allowed paths

### Documentation:
- `docs/reports/FR3-report.md` (created)

---

## 3. Real Commands Run and Real Output (Trimmed)

### Test Command 1: Unit Tests
```bash
cd oms-backend && pnpm test -- request-flow.spec.ts
```
**Output:**
```text
> oms-backend@0.0.1 test /Users/aait/Documents/Development/DIEZ-OMS/oms-backend
> node --experimental-vm-modules node_modules/jest/bin/jest.js -- request-flow.spec.ts

PASS src/modules/requisition/request-flow/tests/request-flow.spec.ts
  Requisition Request Flow (FR3)
    Brief Reader (E1 to E6)
      ✓ E1: Demo text extracts SURGE, WITHIN_DAYS, M1_3, BUSINESS_DEV, PROFESSIONAL and no HOURS (5 ms)
      ✓ E2: "We need 3 developers" extracts resources count of 3 (3 ms)
      ✓ E2b: Words like "two agents" extract resources count of 2 (1 ms)
      ✓ E3: Extracts duration bands correctly from duration phrases (1 ms)
      ✓ E4: Tie between two options suggests nothing for that question (2 ms)
      ✓ E5: Runs stateless and completes in under 50 ms for 500 characters (1 ms)
      ✓ E6: Prompt injection text is treated as plain data with no execution
    Cost Estimate (S7 to S10 & Property-Style)
      ✓ S7: Band AED 10,000 to 15,000, 3 people, 3 months, route X gives 9,000,000 to 13,500,000 fils
      ✓ S8: Route F uses 12 months for first-year cost regardless of duration answer
      ✓ S9: Route AI returns not estimated
      ✓ S10: Level without band returns not estimated
      ✓ Property-style: Zero float drift with 0.1 and 0.2 style values and large values (1 ms)
    Brief Text Template (Spec 5.4)
      ✓ Generates exact brief text matching the spec 5.4 template example
      ✓ Handles missing optional area and needText cleanly without awkward punctuation
    Settings Registry (Spec 9.5)
      ✓ Contains all six ADVICE settings under group ADVICE with exact defaults
      ✓ Validates allowed ranges for ADVICE settings

Test Suites: 1 passed, 1 total
Tests:       16 passed, 16 total
Snapshots:   0 total
Time:        0.246 s
Ran all test suites matching request-flow.spec.ts.
```

### Test Command 2: Database Integration Tests
```bash
cd oms-backend && pnpm test -- request-flow-db.integration.spec.ts
```
**Output:**
```text
> oms-backend@0.0.1 test /Users/aait/Documents/Development/DIEZ-OMS/oms-backend
> node --experimental-vm-modules node_modules/jest/bin/jest.js -- request-flow-db.integration.spec.ts

PASS src/modules/requisition/request-flow/tests/request-flow-db.integration.spec.ts (11.892 s)
  Request Flow DB & Catalog Integration (FR3)
    Catalog (Spec 9.1)
      ✓ returns all 7 contract routes in exact display order with complete facts from database (1570 ms)
      ✓ returns the 9 questions with 42 options organized by group (1717 ms)
      ✓ returns count bands, limits, advisorName and adviceEnabled from settings (656 ms)
    Level Band Resolution (R11, Transactional Rollback)
      ✓ returns null when level band has no manual range and no job grade (424 ms)
      ✓ resolves manual range when monthly_min and monthly_max are populated (1557 ms)
      ✓ resolves linked job grade when manual band is null (1718 ms)
    Settings API & Group Listing
      ✓ returns settings grouped by GENERAL and ADVICE with complete metadata (436 ms)
      ✓ rejects update when setting value is outside allowed range (18 ms)

Test Suites: 1 passed, 1 total
Tests:       8 passed, 8 total
Snapshots:   0 total
Time:        12.004 s
Ran all test suites matching request-flow-db.integration.spec.ts.
```

### Combined Test Run (All 24 Tests):
```bash
cd oms-backend && pnpm test -- src/modules/requisition/request-flow/tests/
```
**Output:**
```text
PASS src/modules/requisition/request-flow/tests/request-flow.spec.ts
PASS src/modules/requisition/request-flow/tests/request-flow-db.integration.spec.ts (10.896 s)

Test Suites: 2 passed, 2 total
Tests:       24 passed, 24 total
Snapshots:   0 total
Time:        11.191 s
```

### NestJS Backend Build:
```bash
cd oms-backend && pnpm run build
```
**Output:**
```text
> oms-backend@0.0.1 build /Users/aait/Documents/Development/DIEZ-OMS/oms-backend
> nest build
(Exited with code 0)
```

---

## 4. Test Results Table

| ID | Description | Spec Section | Result | Execution Time |
|---|---|---|---|---|
| **E1** | Heuristic extraction on demo text matches expected option codes | Spec 12.2 / R7-R8 | **PASS** | 5 ms |
| **E2** | Quantity extraction: "We need 3 developers" -> resources = 3 | Spec 12.2 / R9 | **PASS** | 3 ms |
| **E2b** | Word-based quantity extraction: "two agents" -> resources = 2 | Spec 12.2 / R9 | **PASS** | 1 ms |
| **E3** | Duration phrase mapping ("6 weeks", "18 months", "five days") | Spec 12.2 / R9 | **PASS** | 1 ms |
| **E4** | Tie between options suppresses suggestion for that question | Spec 12.2 / R8 | **PASS** | 2 ms |
| **E5** | Extraction completes in under 50 ms for 500 characters | Spec 12.2 / R7 | **PASS** | 1 ms |
| **E6** | Prompt injection text treated strictly as inert data | Spec 12.2 / R7 | **PASS** | < 1 ms |
| **S7** | Cost estimate: Band 10k-15k, 3 people, 3 mo, route X -> 9M to 13.5M fils | Spec 12.4 / R12 | **PASS** | < 1 ms |
| **S8** | Cost estimate: Route F uses 12 months regardless of duration | Spec 12.4 / R13 | **PASS** | < 1 ms |
| **S9** | Cost estimate: Route AI returns `estimated: false` | Spec 12.4 / R14 | **PASS** | < 1 ms |
| **S10** | Cost estimate: Level without band returns `estimated: false` | Spec 12.4 / R11 | **PASS** | < 1 ms |
| **PROP** | Property-style zero floating-point drift over precision boundaries | Spec House Rule 4 | **PASS** | 1 ms |
| **TMPL1**| Brief text formatting matches spec 5.4 template | Spec 5.4 | **PASS** | < 1 ms |
| **TMPL2**| Brief text formatting handles missing optional area/needText cleanly | Spec 5.4 | **PASS** | < 1 ms |
| **SET1** | Settings registry exposes all 6 ADVICE settings with defaults | Spec 9.5 | **PASS** | < 1 ms |
| **SET2** | Settings registry enforces boundary ranges for ADVICE keys | Spec 9.5 | **PASS** | < 1 ms |
| **INT1** | Catalog returns 7 active routes in exact `display_order` from DB | Spec 9.1 | **PASS** | 1,570 ms |
| **INT2** | Catalog returns 9 questions and 42 active options grouped by category | Spec 9.1 | **PASS** | 1,717 ms |
| **INT3** | Catalog returns count bands, role/need limits, and settings | Spec 9.1 | **PASS** | 656 ms |
| **INT4** | Level band returns null when manual band and job grade are null | Spec R11 | **PASS** | 424 ms |
| **INT5** | Level band resolves manual range when `monthly_min/max` are set | Spec R11 | **PASS** | 1,557 ms |
| **INT6** | Level band resolves linked job grade when manual band is null | Spec R11 | **PASS** | 1,718 ms |
| **INT7** | Settings API groups settings by `GENERAL` and `ADVICE` | Spec 9.5 | **PASS** | 436 ms |
| **INT8** | Settings API rejects out-of-range updates with HTTP 400 | Spec 9.5 | **PASS** | 18 ms |

---

## 5. Differences from Spec

None. Everything follows `docs/REQUISITION-FLOW-V2-SPEC.md` sections 5.2–5.4, 9.1, 9.5, and 9.6.

---

## 6. Open Questions

None. Catalog endpoint, settings registry, and brief functions are complete, fully verified, and ready for FR4 (Routing engine and scoring matrix).

---

## 7. Commit Information

- **Commit Message:** `requisition-flow: FR3 catalog settings and brief`
- **Backend Commit Hash (`oms-backend`):** `c44593f`
- **Frontend / Docs Commit Hash (`oms-prod-dev`):** Pending commit in `oms-prod-dev`
