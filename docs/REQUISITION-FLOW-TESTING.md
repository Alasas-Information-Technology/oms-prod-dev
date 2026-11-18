# Requisition Flow Test Suites & Commands

Comprehensive guide to executing the automated test suites for Requisition Flow Revision 2 across backend and frontend repositories.
All test commands exit with non-zero exit codes on failure for continuous integration.

---

## 1. Test Command Overview

### Backend (`oms-backend`)

| Target | Command | Description |
| :--- | :--- | :--- |
| **Unit tests** | `npm run test:unit` | Fast, in-memory unit tests (brief extractor, factor parsing, normalization). |
| **Integration tests** | `npm run test:integration` | Runs the full suite of 119 request-flow database and service integration tests (`test:request-flow`). |
| **Database integrity** | `npm run test:e2e -- test/e2e/requisition-flow-integrity.e2e-spec.ts` | Executes the read-only integrity checker against the active database (14 Revision 2 invariants + FR0). |
| **Inherited E2E suites** | `npm run test:e2e -- test/e2e/approval-a1-a14.e2e-spec.ts`<br>`npm run test:e2e -- test/e2e/drafts-d1-d20.e2e-spec.ts`<br>`npm run test:e2e -- test/e2e/submit-s1-s14.e2e-spec.ts` | Multi-round approvals, draft lifecycle, delegations, and legacy submit invariant tests. |
| **All Backend tests** | `npm run test:all` | Runs unit, integration, and database integrity suites sequentially; exits non-zero if any test fails. |

### Frontend (`oms-prod-dev`)

| Target | Command | Description |
| :--- | :--- | :--- |
| **Unit tests** | `npm run test:unit` | Vitest runner executing frontend component and utility unit tests. |
| **UI tests (self-starting)** | `npm run test:ui` | Playwright test runner. Configured via `playwright.config.ts` to automatically spin up the test backend (`PORT=4100`, `ADVICE_PROVIDER=stub`) and Next.js dev server (`PORT=3100`). |
| **Specific UI suites** | `npx playwright test e2e/request-flow-four-steps.spec.ts`<br>`npx playwright test e2e/request-flow-wizard.spec.ts`<br>`npx playwright test e2e/request-flow-page.spec.ts`<br>`npx playwright test e2e/request-flow-advice.spec.ts`<br>`npx playwright test e2e/request-flow-screens.spec.ts` | Runs individual Playwright test files against active or managed test servers. |
| **All Frontend tests** | `npm run test:all` | Runs unit tests followed by the Playwright UI suite. |

---

## 2. Test Backend & Server Orchestration

When running Playwright tests (`npm run test:ui`), `playwright.config.ts` manages test processes automatically using the following environment:

| Service | Port | Environment Variables | Managed Command |
| :--- | :--- | :--- | :--- |
| **Test API Backend** | `4100` | `NODE_ENV=test`<br>`ADVICE_PROVIDER=stub`<br>`PORT=4100`<br>`E2E_CAPTURE_DIR=.test-output/advice-captures/` | `npm run start:test-api` |
| **Frontend Web App** | `3100` | `PORT=3100`<br>`NEXT_DIST_DIR=.next-test`<br>`BACKEND_BASE_URL=http://127.0.0.1:4100` | `npm run dev -- --port 3100 --hostname 127.0.0.1` |

> [!NOTE]
> The stub advice provider is selectable **only** when `NODE_ENV=test` and `ADVICE_PROVIDER=stub`. In any other configuration, the stub provider is refused and advice is disabled.

---

## 3. FX3 Stub Directive Table

The test advice provider reads inline directives embedded within the requester's need text (`business_justification`) to produce deterministic model responses without calling external LLM APIs:

| Directive | Model Behavior & Emulated Scenario |
| :--- | :--- |
| `[[stub:video]]` *(default)* | Primary trade-show baseline: Route X (score 94), Interim (39), Full Time (22), Limited Term (20), Expert (6), Seasonal (6), AI (6). Recommends Route X. Returns 3 bullet reasons and per-route one-line reasons. |
| `[[stub:top=ROUTE_CODE]]` | Forces the specified route (e.g. `[[stub:top=F]]`) to score 94 and rank 1st, shifting other routes into baseline order below it. |
| `[[stub:timeout]]` | Emulates provider socket timeout; backend retries once before recording a `FAILED` (`TIMEOUT`) advice record and returning 503. |
| `[[stub:rate429-once]]` | Emulates HTTP 429 Too Many Requests on first attempt; backend catches 429, waits, retries once, and succeeds. |
| `[[stub:invalid]]` | Returns raw string instead of valid JSON structure; normalizer logs `MODEL_OUTPUT_INVALID` and triggers fallback. |
| `[[stub:unknown-route]]` | Injects nonexistent ghost route `ZZ_E2E_GHOST`; normalizer drops unrecognized route, logs to `normalisation_json`, and uses valid routes. |
| `[[stub:omit2]]` | Omits routes `E` and `S` from model response; normalizer records omitted routes as `NULL` score, ranked last. |
| `[[stub:out-of-range]]` | Returns scores outside bounds (-5, 140, "high"); normalizer clamps scores to 0..100 and discards non-numeric entries. |
| `[[stub:pick-mismatch]]` | Model declares pick `F` while scores evaluate `X` highest; normalizer overrules model pick and sets top score as recommended. |
| `[[stub:tie]]` | Produces identical scores for Route X (94) and Route I (94); tie-breaker resolves deterministically via `display_order`. |
| `[[stub:reasons]]` | Returns 6 reasons including monetary figures ("AED 30,000") and HTML markup; normalizer sanitizes to max 4 reasons, strips markup and monetary references. |
| `[[stub:delay=MS]]` | Introduces an artificial processing latency of `MS` milliseconds (e.g. `[[stub:delay=2500]]`) to test frontend loading spinners and timer thresholds. |

*Unknown directives are ignored by the stub parser. Every stub execution persists the captured prompt payload into `E2E_CAPTURE_DIR` for audit verification.*

---

## 4. Test Fixtures & Database Management

All automated tests target the development database `DIEZ-BUILD-DB`. Fixture scripts are strictly idempotent:

```bash
# Verify fixture readiness and load master rows
npm run check:readiness
npm run fixtures:load

# Seed personas and routing test world
npm run seed:e2e
npm run fixtures:routing-load
npm run dev-seed:load
npm run dev-seed:periods-load

# Clean temporary test requests (leaves master and user data intact)
npm run fixtures:requests-clean
```

---

## 5. Security & Secret Safeguards

- No passwords, private keys, database passwords, or auth tokens are committed to documentation or source code.
- Credential references in tests and scripts read strictly from environment variables:
  - `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD`, `DB_DATABASE`
  - `E2E_PERSONA_USER`, `E2E_PERSONA_PASSWORD`
  - `E2E_ADMIN_USER`, `E2E_ADMIN_PASSWORD`
  - `API_BASE_URL`
