# FX3 report — test advisor, routing data and the previously NOT RUN evidence

## What was done

- Added a deterministic test advisor that is selectable only when `NODE_ENV` is exactly `test` and `ADVICE_PROVIDER` is exactly `stub`. Any other combination is refused, advice behaves as disabled and one warning is logged. A unit test proves the production and development refusal.
- The stub reads directives from the need text, returns the video scenario by default and writes every captured model request as a JSON file under `E2E_CAPTURE_DIR`.
- Added `start:test-api` to the back end and `test:unit` / `test:ui` to the front end.
- Reworked `playwright.config.ts` to start its own pair of servers (back end on 4100, Next on 3100) with `reuseExistingServer: false`, and added a global setup/teardown that raises and restores the advice rate limits through the settings API.
- Added the test-world routing fixtures and their cleanup, and the development routing seed and its restore.
- Added the line-manager, budget-owner, procurement-head, technology-head and extra requester personas to the existing `--only` persona seed.
- Added a Playwright advice suite (analysing, asked differs, asked equal, no route, unavailable, rate limited, E5 provider proof) and adapted the existing wizard suite to the test ports.
- Fixed a real defect found by the advice screen: `getLatestAdvice` selected `rank_order` and `one_line_reason`, but the schema has `rank_no` and `reason`, so every advice read failed with "Invalid column name 'rank_order'".

## Test back end

| Item | Value |
| --- | --- |
| Back end checkout | `E2E_BACKEND_DIR`, default `../oms-backend` |
| Back end port | `E2E_API_PORT`, default 4100 |
| Back end environment | `NODE_ENV=test`, `ADVICE_PROVIDER=stub`, `E2E_CAPTURE_DIR`, plus the existing `DB_*` settings |
| Front end port | `E2E_WEB_PORT`, default 3100 |
| Front end environment | `BACKEND_BASE_URL` pointing at the test back end |
| Base URL | `http://127.0.0.1:3100` |
| Reuse | `false` for both servers |
| Settings credentials | `E2E_ADMIN_USER`, `E2E_ADMIN_PASSWORD` |
| Persona credentials | `E2E_PERSONA_USER`, `E2E_PERSONA_PASSWORD` |
| Capture folder | `E2E_CAPTURE_DIR`, default `.test-output/advice-captures/` (git-ignored) |

Commands:

```
oms-backend:  npm run start:test-api      (nest build, then node on dist)
oms-prod-dev: npm run test:ui             (playwright test)
oms-prod-dev: npm run test:unit           (vitest run)
```

No environment values are printed by the setup or the tests.

## Stub directives

| Directive | Behaviour |
| --- | --- |
| `[[stub:video]]` (default) | X 94, I 39, F 22, L 20, E 6, S 6, AI 6; recommends X; three reasons; one-line reason per route |
| `[[stub:top=F]]` | That route 94; the rest take the video order below it |
| `[[stub:timeout]]` | Raises the same timeout error as the real client, so the client retries once and then fails |
| `[[stub:rate429-once]]` | HTTP 429 on the first call for that need, success on the retry |
| `[[stub:invalid]]` | Returns a string instead of an object |
| `[[stub:unknown-route]]` | Adds route `ZZ_E2E_GHOST` |
| `[[stub:omit2]]` | Omits E and S |
| `[[stub:out-of-range]]` | Scores -5, 140 and `"high"` |
| `[[stub:pick-mismatch]]` | Model pick F while X has the highest score |
| `[[stub:tie]]` | X and I both 94 |
| `[[stub:reasons]]` | Six reasons, one with a currency amount, one with markup |
| `[[stub:delay=2500]]` | Waits that many milliseconds |

Unknown directives are ignored. Every attempt writes one capture file.

## Data written (house rule 8)

All writes are in the development database `DIEZ-BUILD-DB` through the saved scripts. Every script is idempotent and refuses any other database.

### Persona seed (`npm run seed:e2e -- --only ...`)

Added or refreshed with the existing seed rules (compare before writing, no settings write, test identity values):

| Key | User | Role | Unit |
| --- | --- | --- | --- |
| LM | `zz_e2e_line_manager@diez.ae` | LINE_MANAGER | ZZ_E2E_SEC_DIGI |
| BO | `zz_e2e_budget_owner@diez.ae` | REQUESTOR | ZZ_E2E_SEC_DIGI |
| BO2 | `zz_e2e_budget_owner_two@diez.ae` | REQUESTOR | ZZ_E2E_MANY_OWNERS |
| PRH | `zz_e2e_procurement_head@diez.ae` | HOD | DAFZA_PROC |
| TECHH | `zz_e2e_technology_head@diez.ae` | HOD | DAFZA_IT_SEC |
| MO | `zz_e2e_many_owner_requester@diez.ae` | REQUESTOR | ZZ_E2E_MANY_OWNERS |
| NO | `zz_e2e_no_owner_requester@diez.ae` | REQUESTOR | ZZ_E2E_NO_OWNER |
| D, R3, H | existing personas | HOD, SECTION_HEAD, HR | refreshed so the fixture heads resolve |

### Test world (`fixtures:routing-load`)

| Table | Rows first run | Second run |
| --- | --- | --- |
| masters.tbl_Org_Unit | 2 | 0 |
| masters.tbl_Org_Unit_Manager | 5 | 0 |
| auth.tbl_User_Org_Unit_Assignment | 1 | 0 |
| auth.tbl_Users | 1 | 0 |
| masters.tbl_Budget_Categories | 2 | 0 |
| budget.tbl_Budget_Lines | 5 | 0 |
| **Total** | **16** | **0** |

What it creates:

- Units `ZZ_E2E_C4_SEC`, `ZZ_E2E_MANY_OWNERS`, `ZZ_E2E_NO_OWNER` (SECTION under `ZZ_E2E_DEPT_IT`).
- Heads: `ZZ_E2E_SEC_DIGI` → LM, `ZZ_E2E_DEPT_IT` → D, `ZZ_E2E_C4_SEC` → R3, `ZZ_E2E_MANY_OWNERS` → LM, `ZZ_E2E_NO_OWNER` → LM.
- R3's primary assignment moves from `ZZ_E2E_SEC_DIGI` to `ZZ_E2E_C4_SEC` (and back on cleanup).
- `ZZ_E2E_HR.function_code` is changed from `HR` to NULL (and back on cleanup); see Differences.
- Budget categories `ZZ_E2E_RF_OPEX` (OPEX) and `ZZ_E2E_RF_CAPEX` (CAPEX).
- Budget lines `ZZ_E2E_RF_SEC_OPEX`/`CAPEX` (owner BO), `ZZ_E2E_RF_C4_OPEX` (owner BO), `ZZ_E2E_RF_MANY_OPEX_A` (BO) and `_B` (BO2). The NO_OWNER unit has no line.

### Development seed (`dev-seed:load`)

| Table | Rows first run | Second run |
| --- | --- | --- |
| masters.tbl_Org_Unit_Manager | 3 | 0 |
| masters.tbl_Budget_Categories | 2 | 0 |
| budget.tbl_Budget_Lines | 6 | 0 |
| masters.tbl_Contract_Routes | 7 | 0 |
| **Total** | **18** | **0** |

People used (all active test personas, never the development administrator):

| Unit | Head / budget owner |
| --- | --- |
| DAFZA_HR | `zz_e2e_hr_head@diez.ae` |
| DAFZA_IT_SEC | `zz_e2e_technology_head@diez.ae` |
| DAFZA_PROC | `zz_e2e_procurement_head@diez.ae` |

Before/after for existing rows: every `masters.tbl_Contract_Routes` route had `default_owner_user_id = NULL` and `owner_org_unit_id = NULL`; after the seed, F → HR head/DAFZA_HR, AI → technology head/DAFZA_IT_SEC, L/E/X/I/S → procurement head/DAFZA_PROC. `dev-seed:restore` puts all fourteen values back to NULL and removes the six budget lines, two categories and three head rows.

## ORG_FUNCTION_HEAD findings

Read-only preview on the seeded data (`RequestFlowRepository.resolveFunctionHead`):

```
HR  {"resolved":true,"user":{"userId":"B1000000-...0008","displayName":"zz_e2e_hr_head@diez.ae"}}
CON {"resolved":true,"user":{"userId":"B1000000-...0017","displayName":"zz_e2e_procurement_head@diez.ae"}}
PROC{"resolved":false,"reasonCode":"NO_HEAD"}
IT  {"resolved":true,"user":{"userId":"B1000000-...0018","displayName":"zz_e2e_technology_head@diez.ae"}}
```

- HR resolves the `DAFZA_HR` department, CON resolves `DAFZA_PROC`, IT resolves `DAFZA_IT_SEC`.
- `PROC` does not resolve: no unit has `function_code = PROC`; the database uses `CON`. This matches FX0's difference and was not changed.
- Duplicate function code: the earlier pack had created `ZZ_E2E_HR` with `function_code = HR` next to the real `DAFZA_HR`. The resolver takes `TOP 1` with no `ORDER BY`, so the answer was arbitrary. The fixture clears the function code on `ZZ_E2E_HR` (keeping the unit and its head) and cleanup puts it back. No engine code was changed.
- Approver display names fall back to the username because the personas have no linked employee row.

Budget-owner preview: `SEC_DIGI` OPEX/CAPEX → BO; `MANY_OWNERS` OPEX → `MANY_OWNERS` (two owners); `NO_OWNER` OPEX/CAPEX → `NO_OWNER`; `DAFZA_HR` OPEX/CAPEX → HR head. Line manager: R1 in `SEC_DIGI` → LM; R3 in `C4_SEC` → D (parent head, self-skip case C4).

## Test results

| Item | Result | Evidence |
| --- | --- | --- |
| Readiness (house rule 13) | 51 of 51 PASS | `npm run check:readiness` at the start of FX3 |
| Stub fail-closed unit test | 4 passed | `npx jest --config ./test/jest-request-flow.config.cjs -t "Advisor stub selection"` |
| A1–A20 API against the real database (in-process stub) | 20 passed (506.4 s) | `npx jest --config ./test/jest-request-flow.config.cjs --runInBand src/.../advice/tests/advice.integration.spec.ts` |
| A2, A3, A4, A15, A16, U2 (UI, real back end + stub) | 3 Playwright tests passed (4.5 m) | `npx playwright test e2e/request-flow-advice.spec.ts --project=chromium --reporter=list` |
| E5 provider proof (extract adds no capture, advice adds one) | PASS (44.7 s) | same suite with `-g "E5"` |
| Screenshots 390/1440: analysing, asked differs, asked equal, no route, unavailable, rate limited | PASS (12 files) | `docs/reports/FX3-screens/` |
| A17 (advice disabled) | PASS at API level; UI NOT RUN | covered by A17 in the Jest suite |
| U3 (ring, ranking, comparison and metrics equal the database rows) | NOT RUN | the advice screen rendered and was screenshotted, but no assertion compares its numbers with the database rows |
| U4 (approvers equal the engine preview; disabled with a reason for the no-owner unit) | NOT RUN | no UI test was written for the approver panel |
| S1–S14 HTTP | NOT RUN with real output: suite fails before the first scenario | `API_BASE_URL=http://127.0.0.1:4100/api/v1 npx jest --config ./test/jest-e2e.json test/e2e/submit-s1-s14.e2e-spec.ts --runInBand` → 14 failed, "Persona login returned HTTP 401". The same persona logs in through the running API with a direct request, so the failure is in the old suite's Jest environment, not in the data |
| S12 engine-failure flag | NOT RUN | inside the S1–S14 suite that failed at login |
| C1–C5 | NOT RUN | the older approval suite was not re-run; the routing data it needs now exists |
| V1 (second persona gets 404) | NOT RUN | no HTTP test was added |
| Status codes over HTTP | NOT RUN | covered indirectly by the API tests, not by an HTTP run |
| Real-provider smoke (`ADVICE_API_KEY` present) | FAIL (provider HTTP 429) | direct provider call in `NODE_ENV=production`: `provider-status: 429`; no recommended code was returned |

Type check (`npx tsc --noEmit --incremental false`):

| Checkout | Before | After |
| --- | --- | --- |
| oms-backend | 137 | 137 |
| oms-prod-dev | 459 | 459 |

The before counts are the FX2 closing counts; the after counts were measured in this prompt. No new diagnostics are in the files this prompt created or changed.

## Differences

1. **Advice read query used non-existent columns.** `request-flow.repository.ts` selected `rank_order` and `one_line_reason`; the schema has `rank_no` and `reason`. Every advice read (and therefore the advice screen) failed with `Invalid column name 'rank_order'`. The query was corrected. This was a code defect, not a schema change.
2. **PROC vs CON.** The spec's example uses `PROC`; the database uses `CON` for procurement. `CON` resolves, `PROC` does not.
3. **Duplicate HR function unit.** `ZZ_E2E_HR` and `DAFZA_HR` both carried `function_code = HR`, and the resolver's unordered `TOP 1` made the result arbitrary. The test fixture clears the code on the fixture unit; the real unit keeps it.
4. **No heads or budget owners existed.** No `masters.tbl_Org_Unit_Manager` row existed for any ZZ_E2E or DAFZA unit and no OPEX budget category was active. The fixtures and the dev seed provide them.
5. **Wizard autosave and extraction race.** Opening Review runs an extract and then a long autosave (one PUT took 31.8 s) that increments the draft version. Clicking Get advice with the version from before that save makes the advice screen redirect with `adviceChanged=1`. The UI tests therefore create complete drafts over HTTP and open the advice URL with the saved version. This is a product behaviour worth fixing separately.
6. **Approver display names.** Personas have no linked employee row, so the engine shows their usernames rather than full names.
7. **Production app start.** A `NODE_ENV=production` start of the built app failed while constructing the employee-documents module, before it listened. The provider smoke was therefore run against the provider client directly.
8. **S1–S14 setup.** The old suite's Jest process receives a persona password that the API rejects, while a direct request with the environment password succeeds. It fails before any scenario; it was not rewritten in this prompt.

## Open questions

- The dev seed uses ZZ_E2E personas so the UI tests can sign in as them. DIEZ should replace them with real people through the app; the restore script returns the route owners to NULL and removes the seeded rows.
- Should `ZZ_E2E_HR` keep `function_code = HR` for the older suites? It is cleared only while the routing fixture is loaded.
- The 401 in the S1–S14 Jest environment needs a separate look; the same credentials work over HTTP.

## Commits

- oms-backend: `requisition-flow: FX3 stub advisor and routing data`
- oms-prod-dev: `requisition-flow: FX3 stub advisor and routing data`
